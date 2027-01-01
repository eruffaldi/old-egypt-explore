import * as C from './core';
import { EVENTS, FLOORS, OBJECTS, PERIODS, PLACES, POLITIES, SOURCES, TECH, TECHCOLS, Y0, Y1, type Cert, type Ev, type Obj } from './data';
import { APPROX, OBJSUB, clampMap, mapsUrl, placeLinks } from './links';
import { CITIES, georef, monOn, plateFor, plateGeo, type City, type Mon } from './cities';
import type { CityMode } from './cityview';
import { MapScene, type Assets, type Mode } from './scene';

const $ = <E extends HTMLElement = HTMLElement>(s: string): E => document.querySelector<E>(s)!;
const KEY = 'nilo4d.v1';
interface Save { y: number; mode: Mode; seen: string[]; by: 'fl' | 'yr'; split?: number }
const st: Save = { y: -1274, mode: 'geo', seen: [], by: 'fl' };
try { const r = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>; if (typeof r.y === 'number' && isFinite(r.y)) st.y = C.clampYear(r.y); if (r.mode === 'hex') st.mode = 'hex'; if (Array.isArray(r.seen)) st.seen = r.seen.filter(i => OBJECTS.some(o => o.id === i)); if (r.by === 'yr') st.by = 'yr'; if (typeof r.split === 'number' && r.split > 0 && r.split < 1) st.split = r.split; } catch { /* archivio non disponibile */ }
const save = (): void => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ignora */ } };

let plate = 0, pinned = false, city: City | undefined, cmode: CityMode = 'src', mon: Mon | undefined;
type Tab = 'now' | 'mus' | 'tec' | 'src';
let tab: Tab = 'now', sel: string | undefined, place: string | undefined, tour = -1, q = '', scene: MapScene | undefined, playing = false;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CERT: Record<Cert, string> = { ok: '', ca: 'data indicativa', disc: 'data discussa', trad: 'data tradizionale' };
const esc = (s: string): string => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const srcs = (s: string[]): string => s.map(i => SOURCES.find(x => x.id === i)!).map(x => x.t.split(/[,(]/)[0].trim()).join('; ');
const order = (): Obj[] => st.by === 'yr' ? [...OBJECTS].sort((a, b) => C.midYear(a) - C.midYear(b)) : ['2', '1', '0', '3', '-1'].flatMap(f => OBJECTS.filter(o => o.fl === f));

const linkHtml = (id: string, only?: string): string => placeLinks(id).filter(l => !only || l.n === only).map(l => `<div class="go2"><b>${l.n}</b><a href="${esc(l.wiki)}" target="_blank" rel="noopener">Wikipedia${l.en ? ' (inglese)' : ''}</a><a href="${esc(l.maps)}" target="_blank" rel="noopener">Google Maps</a></div>`).join('') + (APPROX.has(id) ? '<p class="mut">Su Google Maps il punto è approssimato.</p>' : '');
const evHtml = (e: Ev): string => { const d = C.evDistance(e, st.y), on = d <= C.WIN; return `<button class="ev ${on ? 'now' : ''}" data-ev="${EVENTS.indexOf(e)}"><time>${e.c === 'ok' ? '' : 'c. '}${C.fmtRange(e.y, e.y2 ?? e.y)}</time><span><strong>${e.t}</strong>${e.d}<span class="tag"> ${PLACES[e.p].n}${CERT[e.c] ? ' · ' + CERT[e.c] : ''}${e.link ? ' · <span class="lk">contatto Egitto–Europa</span>' : ''}</span></span></button>`; };

function body(): void {
  const y = st.y, B = $('#body'); let h = '';
  if (tab === 'now' && city) {
    const c = city, g = georef(c), pl = plate ? c.plates[plate - 1] : undefined, ck = pl ? pl.c.length : c.m.filter(m => m.fit).length, src = pl ?? c, err = pl ? plateGeo(g, pl).rms : g.rms, cur = [...c.ep].reverse().find(e => y >= e.y) ?? c.ep[0];
    h = `<h2>${PLACES[c.id].n}, la pianta</h2><p class="mut">${cmode === 'src' ? 'Fonte: la tavola storica, con i monumenti riportati sopra.' : cmode === 'map' ? 'Pianta: la stessa tavola ricalcata, in scala e con il nord in alto.' : 'Esagoni: versione semplificata da gioco, sulle stesse posizioni.'}</p>
    <h3>La città nel tempo</h3><div class="bar">${c.ep.map((e, i) => `<button data-ep="${i}" aria-pressed="${e === cur && y >= e.y}">${e.n}<br><span style="font-weight:400">${C.fmtYear(e.y)}</span></button>`).join('')}</div><p>${y >= cur.y ? cur.d : 'Prima delle fasi descritte qui.'}</p>
    <h3>Tavole disponibili</h3><div class="bar">${[c.label, ...c.plates.map(p => p.label)].map((l, i) => `<button data-plate="${i}" aria-pressed="${i === plate}">${l}</button>`).join('')}</div>
    <h3>Monumenti nel ${C.fmtYear(y)}</h3>${[...c.m].sort((a, b) => a.y - b.y).map(m => { const on = monOn(m, y), i = c.m.indexOf(m); return `<button class="ev ${mon === m ? 'now' : ''}" data-mon="${i}"><time>c. ${C.fmtYear(m.y)}</time><span><strong>${m.n}</strong>${m.d}<span class="tag"> ${on ? '' : y < m.y ? 'Non ancora costruito' : 'Già in rovina o abbandonato'}</span></span></button>${mon === m && m.ll ? `<div class="go2"><b>${m.n}</b><a href="${esc(mapsUrl(m.ll[0], m.ll[1]))}" target="_blank" rel="noopener">Google Maps</a></div>` : ''}`; }).join('')}
    <h3>La tavola scelta</h3><p><a href="${esc(src.url)}" target="_blank" rel="noopener">${src.title}</a></p><p>${src.who}, ${src.when}. ${src.lic}.</p>${pl ? '' : `<p style="margin-top:6px">${c.note}</p>`}
    <p class="mut" style="margin-top:6px">${c.mpp && !pl ? 'Allineamento: un monumento e la barra di scala della tavola, quindi senza verifica indipendente.' : ck < 3 ? 'Allineamento: due punti di controllo, quindi senza verifica indipendente.' : `Allineamento: ${ck} punti di controllo, scarto medio ${Math.round(err)} m.`} Pianta ed esagoni uniscono le tavole. Le date di mura e quartieri sono una sintesi indicativa.</p>
    <h3>Il luogo</h3>${linkHtml(c.id)}`;
  } else if (tab === 'now' && place) {
    const p = PLACES[place], os = C.placeObjects(place), es = C.placeEvents(place);
    h = `<div class="bar"><button data-back>◂ Torna al ${C.fmtYear(y)}</button></div><h2>${p.n}</h2><p class="mut">${Math.abs(p.lat).toFixed(2)}° N, ${Math.abs(p.lon).toFixed(2)}° ${p.lon < 0 ? 'O' : 'E'} · sulla mappa: ${C.fmtRange(p.a, p.b)}</p>${CITIES.some(c => c.id === place) ? `<div class="bar"><button class="go" data-city="${place}">Apri la pianta della città</button></div>` : ''}${p.note ? `<p>${p.note}</p>` : ''}<h3>Esplora il luogo</h3>${linkHtml(place)}${es.length ? '<h3>Che cosa succede qui</h3>' + es.map(evHtml).join('') : ''}${os.length ? '<h3>Al Museo Egizio da qui</h3>' + os.map(obHtml).join('') : ''}`;
  } else if (tab === 'now') {
    const os = OBJECTS.filter(o => C.objActive(o, y)), zs = C.zonesAt(y);
    h = `<h2>Intanto, nel ${C.fmtYear(y)}</h2><p class="mut">Gli eventi più vicini all’anno scelto. In evidenza quelli entro ${C.WIN} anni.</p><div id="leg">${zs.map(z => `<span><i style="background:${POLITIES[z.k].col}"></i>${POLITIES[z.k].n}</span>`).join('')}</div>
    <h3>In Egitto e Nubia</h3>${C.nearestEvents(y, 'E', 3).map(evHtml).join('')}<h3>In Europa</h3>${C.nearestEvents(y, 'X', 4).map(evHtml).join('')}<h3>Vicino Oriente e Nord Africa</h3>${C.nearestEvents(y, 'O', 2).map(evHtml).join('')}${os.length ? `<h3>Reperti del museo di quest’epoca</h3>${os.map(obHtml).join('')}` : ''}<h3>Piante di città</h3><p class="mut">Otto luoghi da vedere da vicino, in epoche diverse: tavole storiche, pianta ed esagoni.</p><div class="bar">${CITIES.map(c => `<button data-city="${c.id}">${PLACES[c.id].n}</button>`).join('')}</div><p class="mut" style="margin-top:16px">Territori indicativi: servono a confrontare, non a tracciare confini.</p>`;
  } else if (tab === 'mus') {
    const list = order().filter(o => C.normalize(`${o.n} ${o.prov} ${o.inv ?? ''} ${o.d}`).includes(C.normalize(q)));
    h = `<h2>Dalla sala alla mappa</h2><p class="mut">${OBJECTS.length} reperti. Tocca un reperto per vedere luogo ed epoca, spunta quelli visti: ${st.seen.length} su ${OBJECTS.length}.</p>
    <div class="bar"><button class="go" data-tour="0">${tour < 0 ? 'Comincia la visita' : 'Ricomincia'}</button>${tour >= 0 ? `<button data-tour="${tour - 1}">◂</button><button data-tour="${tour + 1}">${tour + 1} di ${OBJECTS.length} ▸</button>` : ''}<button data-by="fl" aria-pressed="${st.by === 'fl'}">Per piano</button><button data-by="yr" aria-pressed="${st.by === 'yr'}">Per epoca</button></div>
    <input id="q" type="search" placeholder="Cerca: Gebelein, 1380, papiro" aria-label="Cerca un reperto" value="${esc(q)}">`;
    let f = ''; for (const o of list) { if (st.by === 'fl' && f !== o.fl) { f = o.fl; h += `<h3>${FLOORS[f]}</h3>`; } h += obHtml(o); }
    if (!list.length) h += '<p style="margin-top:14px">Nessun reperto corrisponde alla ricerca.</p>';
    h += '<p class="mut" style="margin-top:16px">Piani dalla mappa del museo, sale da una guida di terze parti: gli allestimenti cambiano, conferma all’ingresso.</p>';
  } else if (tab === 'tec') {
    h = `<h2>Chi c’era già arrivato?</h2><p class="mut">Anno di diffusione, sempre indicativo. In blu ciò che nel ${C.fmtYear(y)} è già comune.</p>${TECH.map(t => `<div class="te"><strong>${t.n}</strong><p class="mut">${t.d}</p><div>${t.y.map((v, i) => `<span class="${v <= y ? 'on' : ''}"><b>${C.fmtYear(v)}</b>${TECHCOLS[i]}</span>`).join('')}</div></div>`).join('')}<p class="mut" style="margin-top:14px">Sintesi da Broodbank 2013 e Cunliffe 2008.</p>`;
  } else {
    const li = (on: boolean) => SOURCES.filter(s => !!s.u === on).map(s => `<div class="src">${s.u ? `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>` : `<strong>${s.t}</strong>`}<p class="mut">${s.n}</p></div>`).join('');
    h = `<h2>Fonti e limiti</h2><p>Le date egizie seguono Hornung, Krauss e Warburton 2006, che coincide con le schede del museo. Prima del 664 a.C. possono spostarsi: di qualche decennio nel Nuovo Regno, di oltre un secolo nell’Antico.</p>
    <h3>Consultate online per questa mappa</h3>${li(true)}<h3>Opere di riferimento</h3><p class="mut">Citate come letteratura di base, non riaperte pagina per pagina durante la preparazione.</p>${li(false)}
    <h3>Piante di città</h3>${CITIES.map(c => `<div class="src"><a href="${esc(c.url)}" target="_blank" rel="noopener">${PLACES[c.id].n}: ${c.title}</a><p class="mut">${c.who}, ${c.when}. ${c.lic}.</p>${c.plates.map(p => `<p style="margin-top:6px"><a href="${esc(p.url)}" target="_blank" rel="noopener">${p.title}</a></p><p class="mut">${p.who}, ${p.when}. ${p.lic}.</p>`).join('')}</div>`).join('')}<h3>Licenze</h3><p>Codice MIT, © 2027 Emanuele Ruffaldi. Tavole e altri materiali mantengono le proprie licenze. <a href="https://github.com/eruffaldi/old-egypt-explore" target="_blank" rel="noopener">Codice sorgente</a>, <a href="https://github.com/eruffaldi/old-egypt-explore/blob/main/CREDITS.md" target="_blank" rel="noopener">crediti completi</a>.</p><p class="mut" style="margin-top:6px">Progetto indipendente, non affiliato al Museo Egizio.</p><h3>Mappa</h3><p>Costa, laghi e fiumi: Natural Earth (pubblico dominio). Rilievo e colori: immagini NASA distribuite con three-globe. Proiezione equirettangolare, parallelo standard 36° N, rilievo esagerato.</p>
    <p style="margin-top:8px">La costa è quella di oggi: nell’antichità il Delta aveva più rami e lagune diverse. Il lago Nasser e il canale di Suez sono stati tolti. La fascia verde del Nilo, i territori e gli esagoni sono schematici. Le coordinate dei siti sono state confrontate con quelle di Wikipedia, dove presenti.</p>`;
  }
  B.innerHTML = h;
}
function obHtml(o: Obj): string {
  const on = sel === o.id, y = C.midYear(o);
  return `<div class="ob" id="o-${o.id}"><label><input type="checkbox" data-seen="${o.id}" aria-label="Visto: ${o.n}" ${st.seen.includes(o.id) ? 'checked' : ''}></label><div><button data-ob="${o.id}" aria-expanded="${on}"><strong>${o.n}</strong><br><span class="mut">${o.c === 'ok' ? '' : 'c. '}${C.fmtRange(o.a, o.b)} · ${o.p ? PLACES[o.p].n : 'luogo ignoto'}${o.rm ? ' · ' + o.rm : ''}</span></button>${on ? `<p>${o.d}</p><p class="mut">${o.prov}${o.inv ? ' · ' + (o.u ? `<a href="${o.u}" target="_blank" rel="noopener">${o.inv}</a>` : o.inv) : ''}<br>Fonte: ${srcs(o.s)}</p>${o.p ? linkHtml(o.p, OBJSUB[o.id] ?? PLACES[o.p].n) : ''}<p style="margin-top:8px"><b>Negli stessi anni in Europa</b></p>${C.nearestEvents(y, 'X', 2).map(evHtml).join('')}` : ''}</div></div>`;
}

function year(y: number, full = true): void {
  st.y = C.clampYear(y); const k = C.kingAt(st.y); $('#year').textContent = C.fmtYear(st.y); $('#hud h1').textContent = city ? PLACES[city.id].n : 'Nilo 4D';
  $('#era').textContent = [C.periodAt(st.y).n, city ? '' : k?.n, st.mode === 'hex' && !city ? `turno ${C.turnOf(st.y)}` : ''].filter(Boolean).join(' · ');
  const r = $<HTMLInputElement>('#yr'); r.value = String(st.y); r.setAttribute('aria-valuetext', C.fmtYear(st.y)); scene?.setYear(st.y); if (city && !pinned) void showPlate(plateFor(city, st.y)); if (full) { if (tab === 'now' || tab === 'tec') body(); save(); }
}
function go(t: Tab): void { tab = t; document.querySelectorAll<HTMLElement>('#tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === t))); body(); $('#body').scrollTop = 0; }
function stop(): void { playing = false; $('#play').textContent = 'Scorri il tempo'; }
function openObj(id: string): void { closeCity(); stop(); const o = OBJECTS.find(x => x.id === id)!; sel = sel === id && tour < 0 ? undefined : id; if (sel) { year(C.midYear(o)); if (o.p) { const p = PLACES[o.p]; scene?.view(p.lon, p.lat, 9); } else scene?.view(30.8, 27.2, 15); } body(); document.getElementById('o-' + id)?.scrollIntoView({ block: 'nearest' }); }
function openEv(e: Ev): void { closeCity(); stop(); year(e.y); const p = PLACES[e.p]; scene?.view(p.lon, p.lat, 12); }

// ---- segnaposti
const pins = new Map<string, HTMLButtonElement>();
for (const [k, p] of Object.entries(PLACES)) { const b = document.createElement('button'); b.className = 'pin'; b.innerHTML = `<i></i><b>${p.n}</b>`; b.dataset.p = k; b.hidden = true; b.onclick = () => { stop(); place = k; go('now'); scene?.touch(); }; $('#pins').append(b); pins.set(k, b); }
const cpins: HTMLButtonElement[] = [];
function drawCity(): void {
  const s = scene!, v = s.city!, W = $('#map').clientWidth, H = $('#map').clientHeight, boxes: number[][] = [[0, 0, Math.min(W * .5, 260), 84], [W - 205, 0, W, 108], [W - 215, H - 60, W, H], [0, H - (cmode === 'src' ? 114 : 48), 150, H]], hit = (a: number[]) => boxes.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  v.c.m.map((m, i) => ({ m, i, on: monOn(m, st.y) })).sort((a, b) => Number(b.m === mon) - Number(a.m === mon) || Number(b.on) - Number(a.on) || Number(!!b.m.eg) - Number(!!a.m.eg)).forEach(({ m, i, on }) => {
    const b = cpins[i], [x, z] = v.monAt(m), c = s.at(x, z, v.mode === 'src' ? 0 : .25), dot = [c.x - 8, c.y - 8, c.x + 8, c.y + 8]; if (!c.v || hit(dot)) { b.hidden = true; return; }
    const lw = m.n.length * 7.4 + 14, lab = [c.x + 9, c.y - 11, c.x + 12 + lw, c.y + 11], ok = !hit(lab) && c.x + lw < W; boxes.push(dot); if (ok) boxes.push(lab);
    b.hidden = false; b.style.transform = `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px)`; b.style.setProperty('--c', m.eg ? '#8a5a10' : '#4a3a30'); b.className = `pin${m.eg ? ' po' : ''}${on ? '' : ' off'}${ok ? '' : ' nolab'}${m === mon ? ' sel' : ''}`;
  });
  $('#north svg').style.transform = `rotate(${(s.heading * 180 / Math.PI).toFixed(1)}deg)`;
  const t = s.controls.target, hd = s.heading, p = s.at(t.x, t.z), q = s.at(t.x + Math.cos(hd), t.z - Math.sin(hd)), ppm = Math.hypot(q.x - p.x, q.y - p.y) * v.k; let L = 10; for (const n of [20, 50, 100, 200, 500, 1000, 2000, 5000]) if (n * ppm < 120) L = n;
  $('#scale i').style.width = `${(L * ppm).toFixed(0)}px`; $('#scale b').textContent = L >= 1000 ? `${L / 1000} km` : `${L} m`;
}
const planImg = (c: City, i: number): Promise<HTMLImageElement> => image('data:image/webp;base64,' + $('#plan-' + (i ? c.plates[i - 1].key : c.id)).textContent!.trim());
async function showPlate(i: number): Promise<void> { const c = city; if (!c || i === plate) return; plate = i; const im = await planImg(c, i).catch(() => undefined); if (!im || city !== c || plate !== i) return; scene?.cityPlate(i, im); plateBtn(); if (tab === 'now') body(); }
function plateBtn(): void { const b = $('#cplate'); b.hidden = !city || cmode !== 'src'; if (city) b.textContent = `Tavola ${plate + 1} di ${city.plates.length + 1} ▸`; }
async function openCity(id: string): Promise<void> {
  const c = CITIES.find(x => x.id === id); if (!c || !scene) return; stop(); const y = c.m.filter(m => monOn(m, st.y)).length < c.m.length * .6 ? c.y : st.y, i = plateFor(c, y), img = await planImg(c, i).catch(() => undefined); if (!img) return; plate = i; pinned = false;
  city = c; mon = undefined; place = id; cmode = 'src'; st.y = y;
  cpins.splice(0).forEach(b => b.remove()); c.m.forEach((m, i) => { const b = document.createElement('button'); b.className = 'pin'; b.innerHTML = `<i></i><b>${m.n}</b>`; b.ariaLabel = m.n; b.hidden = true; b.onclick = () => pick(i); $('#pins').append(b); cpins.push(b); });
  pins.forEach(b => { b.hidden = true; }); ui(true); scene.openCity(c, img, plate, st.y, cmode); cview(cmode); year(st.y); go('now');
}
function ui(on: boolean): void { for (const s of ['#cmode', '#cviews', '#north', '#scale']) $(s).hidden = !on; for (const s of ['#mode', '#views']) $(s).hidden = on; $('#map').classList.toggle('city', on); $('#map').classList.toggle('hex', on ? cmode === 'hex' : st.mode === 'hex'); }
function cview(m: CityMode): void { cmode = m; $('#map').classList.toggle('hex', m === 'hex'); document.querySelectorAll<HTMLElement>('#cmode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === m))); scene?.cityMode(m); plateBtn(); if (tab === 'now') body(); }
function closeCity(): void { if (!city) return; const id = city.id; city = undefined; mon = undefined; cpins.splice(0).forEach(b => b.remove()); ui(false); plateBtn(); scene?.closeCity(st.y); place = id; year(st.y); go('now'); }
function pick(i: number): void { stop(); mon = city!.m[i]; if (scene?.city) scene.frameCity(scene.city.monAt(mon), 13); tab = 'now'; go('now'); document.querySelector(`[data-mon="${i}"]`)?.scrollIntoView({ block: 'center' }); }
function drawPins(): void {
  if (scene!.city) return drawCity();
  const s = scene!; const y = st.y, zs = C.zonesAt(y), W = $('#map').clientWidth, H = $('#map').clientHeight, so = OBJECTS.find(o => o.id === sel)?.p, boxes: [number, number, number, number][] = [[0, 0, Math.min(W * .62, 330), 92], [W - 190, 0, W, 62], [W - 245, H - 60, W, H]];
  const hit = (a: [number, number, number, number]) => boxes.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  const L = Object.entries(PLACES).map(([k, p]) => { const ev = EVENTS.some(e => e.p === k && C.evActive(e, y)), ob = C.placeObjects(k).some(o => C.objActive(o, y)), al = y >= p.a && y <= p.b; return { k, p, ev, ob, on: al || ev || ob, w: p.pr + (ev ? 6 : 0) + (ob ? 3 : 0) + (k === so || k === place ? 50 : 0) }; }).sort((a, b) => b.w - a.w);
  for (const { k, p, ev, ob, on } of L) {
    const b = pins.get(k)!; if (!on) { b.hidden = true; continue; }
    const c = s.screen(p.lon, p.lat), dot: [number, number, number, number] = [c.x - 9, c.y - 9, c.x + 9, c.y + 9]; if (!c.v || hit(dot)) { b.hidden = true; continue; }
    const lw = p.n.length * 7.4 + 14, lab: [number, number, number, number] = [c.x + 9, c.y - 11, c.x + 12 + lw, c.y + 11], ok = !hit(lab) && c.x + lw < W; boxes.push(dot); if (ok) boxes.push(lab);
    const o = C.ownerAt(zs, p.lon, p.lat); b.hidden = false; b.style.transform = `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px)`; b.style.setProperty('--c', o < 0 ? '#4a3a30' : `color-mix(in srgb,${POLITIES[o].col} 72%,#1b0f08)`);
    b.className = `pin${ev ? ' pe' : ob ? ' po' : ''}${C.isBig(k, y) ? ' big' : ''}${ok ? '' : ' nolab'}${k === so || k === place ? ' sel' : ''}`; b.ariaLabel = p.n;
  }
}

// ---- comandi
const pct = (y: number): number => (y - Y0) / (Y1 - Y0) * 100;
$('#bands').innerHTML = PERIODS.map(p => `<i title="${p.n}" style="left:${pct(p.a)}%;width:${pct(p.b) - pct(p.a)}%;background:${p.c}"></i>`).join('');
$('#ticks').innerHTML = EVENTS.map(e => `<i style="left:${pct(e.y)}%;${e.link ? 'background:var(--red)' : ''}"></i>`).join('');
$('#yr').addEventListener('input', e => { stop(); if (!city) place = undefined; year(Number((e.target as HTMLInputElement).value)); });
const jump = (d: 1 | -1): void => { stop(); if (!city) place = undefined; year(C.nextStop(st.y, d)); if (tab !== 'now' && tab !== 'tec') go('now'); };
$('#prev').onclick = () => jump(-1); $('#next').onclick = () => jump(1);
$('#play').onclick = () => {
  if (playing) return stop(); playing = true; if (!city) place = undefined; $('#play').textContent = 'Ferma'; if (st.y >= Y1) year(Y0); let last = performance.now(), yy = st.y, lb = 0;
  const f = (t: number): void => { if (!playing) return; yy += (t - last) / 1000 * 45; last = t; const upd = t - lb > 700; if (upd) lb = t; year(yy, upd); if (yy >= Y1) stop(); else requestAnimationFrame(f); }; requestAnimationFrame(f);
};
const VIEWS: Record<string, [number, number, number]> = { eg: [30.8, 27.2, 15], eu: [14, 44, 25], all: [20, 36, 42] };
document.querySelectorAll<HTMLElement>('#views button').forEach(b => { b.onclick = () => scene?.view(...VIEWS[b.dataset.v!]); });
function mode(m: Mode): void { st.mode = m; $('#map').classList.toggle('hex', m === 'hex'); document.querySelectorAll<HTMLElement>('#mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m))); scene?.setMode(m, st.y); year(st.y); }
document.querySelectorAll<HTMLElement>('#mode button').forEach(b => { b.onclick = () => mode(b.dataset.m as Mode); });
document.querySelectorAll<HTMLElement>('#tabs button').forEach(b => { b.onclick = () => { if (!city) place = undefined; go(b.dataset.t as Tab); scene?.touch(); }; });
$('#body').addEventListener('click', e => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('[data-ev],[data-ob],[data-tour],[data-by],[data-back],[data-city],[data-mon],[data-ep],[data-plate]'); if (!t) return; const d = t.dataset;
  if (d.ep) { stop(); pinned = false; mon = undefined; year(city!.ep[+d.ep].y); return; } if (d.plate) { pinned = true; cview('src'); void showPlate(+d.plate); return; }
  if (d.city) { void openCity(d.city); return; } if (d.mon) { pick(+d.mon); return; }
  if (d.ev) { const ev = EVENTS[+d.ev]; openEv(ev); place = ev.p; go('now'); } else if (d.ob) { tour = -1; openObj(d.ob); } else if (d.by) { st.by = d.by as 'fl' | 'yr'; tour = -1; save(); body(); } else if ('back' in d) { place = undefined; go('now'); scene?.touch(); }
  else if (d.tour) { q = ''; const o = order(); tour = Math.max(0, +d.tour); if (tour >= o.length) { tour = -1; sel = undefined; body(); return; } openObj(o[tour].id); }
});
$('#body').addEventListener('change', e => { const t = e.target as HTMLInputElement, id = t.dataset.seen; if (!id) return; st.seen = t.checked ? [...new Set([...st.seen, id])] : st.seen.filter(x => x !== id); save(); });
$('#body').addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.id !== 'q') return; q = t.value; const c = t.selectionStart ?? 0; body(); const n = $<HTMLInputElement>('#q'); n.focus(); n.setSelectionRange(c, c); });

$('#cplate').onclick = () => { pinned = true; void showPlate((plate + 1) % (city!.plates.length + 1)); };
$('#cback').onclick = closeCity; $('#cfit').onclick = () => { mon = undefined; scene?.frameCity(); body(); };
document.querySelectorAll<HTMLElement>('#cmode button').forEach(b => { b.onclick = () => cview(b.dataset.c as CityMode); });

// ---- maniglia tra mappa e testo (telefono)
const grip = $('#grip'), TOT = (): number => document.body.clientHeight;
function split(px: number, keep = true): void { const H = TOT(), h = clampMap(px, H, $('#time').offsetHeight + grip.offsetHeight + $('#tabs').offsetHeight); document.body.style.setProperty('--mh', h + 'px'); st.split = h / H; grip.setAttribute('aria-valuenow', String(Math.round(h / H * 100))); if (keep) save(); }
const reset = (): void => { st.split = undefined; document.body.style.removeProperty('--mh'); grip.removeAttribute('aria-valuenow'); save(); };
let drag: { y: number; h: number; moved: boolean } | undefined, tap = 0;
grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); drag = { y: e.clientY, h: $('#map').offsetHeight, moved: false }; grip.classList.add('on'); });
grip.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientY - drag.y) > 3) drag.moved = true; if (drag.moved) split(drag.h + e.clientY - drag.y, false); });
const end = (e: PointerEvent): void => { if (!drag) return; const m = drag.moved; drag = undefined; grip.classList.remove('on'); if (m) save(); else if (e.type === 'pointerup') { if (e.timeStamp - tap < 350) reset(); tap = e.timeStamp; } };
grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
grip.addEventListener('keydown', e => { const d = e.key === 'ArrowUp' ? -40 : e.key === 'ArrowDown' ? 40 : 0; if (d) { e.preventDefault(); split($('#map').offsetHeight + d); } else if (e.key === 'Home') reset(); });
addEventListener('resize', () => { if (st.split && grip.offsetHeight) split(st.split * TOT(), false); });
if (st.split && grip.offsetHeight) split(st.split * TOT(), false);

// ---- avvio: prima l'interfaccia, poi il payload
go('now'); year(st.y);
const image = (u: string): Promise<HTMLImageElement> => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
async function hydrate(): Promise<void> {
  try {
    const P = JSON.parse(new TextDecoder().decode(C.decode64($('#app-payload').textContent!))) as Omit<Assets, 'height' | 'biome'> & { height: string; biome: string }; $('#app-payload').remove();
    const [height, biome] = await Promise.all([image('data:image/png;base64,' + P.height), image('data:image/jpeg;base64,' + P.biome)]);
    scene = new MapScene($('#map'), { ...P, height, biome }, reduced); scene.onFrame = drawPins; mode(st.mode); $('#load').remove();
  } catch (e) { console.error(e); $('#load').textContent = 'Questo browser non riesce a mostrare la mappa 3D. Eventi, reperti e fonti restano consultabili qui sotto.'; }
}
requestAnimationFrame(() => setTimeout(() => void hydrate(), 30));

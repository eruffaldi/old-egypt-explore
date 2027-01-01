import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EVENTS, KINGS, OBJECTS, PERIODS, PLACES, POLITIES, SOURCES, TECH, TECHCOLS, Y0, Y1 } from '../data';
import * as C from '../core';
import * as K from '../cities';
import { existsSync } from 'node:fs';
import * as L from '../links';

describe('geografia', () => {
  it('SSR-01 la proiezione è invertibile', () => { for (const p of Object.values(PLACES)) { const [x, z] = C.project(p.lon, p.lat), [a, b] = C.unproject(x, z); expect(a).toBeCloseTo(p.lon, 9); expect(b).toBeCloseTo(p.lat, 9); } });
  it('SR-01 ogni luogo cade dentro la mappa', () => { for (const p of Object.values(PLACES)) { expect(p.lon).toBeGreaterThan(C.BOUNDS.l0); expect(p.lon).toBeLessThan(C.BOUNDS.l1); expect(p.lat).toBeGreaterThan(C.BOUNDS.b0); expect(p.lat).toBeLessThan(C.BOUNDS.b1); } });
  it('SR-01 ogni luogo sta sulla terraferma (relitto e isole minori esclusi), tolleranza 0,15°', () => {
    const land = JSON.parse(readFileSync('assets/vector.json', 'utf8')).land as number[][][];
    const inside = (x: number, y: number) => land.some(rs => rs.reduce((h, r) => { for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] / 1e3 > y !== r[j + 1] / 1e3 > y && x < (r[j] - r[i]) * (y * 1e3 - r[i + 1]) / (r[j + 1] - r[i + 1]) / 1e3 + r[i] / 1e3) h = !h; return h; }, false));
    const bad = Object.entries(PLACES).filter(([k, p]) => !['uluburun', 'keros', 'pitecusa'].includes(k) && ![[0, 0], [.15, 0], [-.15, 0], [0, .15], [0, -.15]].some(([a, b]) => inside(p.lon + a, p.lat + b))).map(([k]) => k);
    expect(bad).toEqual([]);
  });
  it('SSR-04 centro esagono e ricerca coincidono', () => { for (let r = 0; r < C.ROWS; r += 3) for (let c = 0; c < C.COLS; c += 5) { const [x, z] = C.hexCenter(c, r); expect(C.hexAt(x + .2, z - .2)).toEqual([c, r]); } });
});
describe('tempo', () => {
  it('SSR-02 anni a.C./d.C. senza anno zero', () => { expect(C.fmtYear(-1274)).toBe('1274 a.C.'); expect(C.fmtYear(79)).toBe('79 d.C.'); expect(C.fmtYear(0)).toBe('1 a.C.'); expect(C.yearsBetween(-1, 1)).toBe(1); expect(C.yearsBetween(-1274, -1259)).toBe(15); });
  it('SR-02 i periodi coprono tutto l’arco senza buchi', () => { expect(PERIODS[0].a).toBe(Y0); expect(PERIODS.at(-1)!.b).toBe(Y1); PERIODS.slice(1).forEach((p, i) => expect(p.a).toBe(PERIODS[i].b)); });
  it('SR-02 i regni sono ordinati', () => { KINGS.slice(1).forEach((k, i) => expect(k.a).toBeGreaterThan(KINGS[i].a)); });
  it('SR-02 sincronismi noti', () => { expect(C.kingAt(-1274)?.n).toBe('Ramesse II'); expect(C.periodAt(-1585).n).toBe('Secondo Periodo Intermedio'); expect(C.kingAt(-2500)?.n).toBe('Cheope'); expect(C.kingAt(-1180)?.n).toBe('Ramesse III'); });
  it('SR-05 avanti e indietro tra eventi', () => { expect(C.nextStop(-1275, 1)).toBe(-1274); expect(C.nextStop(-1274, -1)).toBe(-1320); expect(C.nextStop(Y1, 1)).toBe(Y1); });
});
describe('contenuti', () => {
  const ids = new Set(SOURCES.map(s => s.id));
  it('SR-03 ogni evento e reperto cita fonti esistenti', () => { for (const e of [...EVENTS, ...OBJECTS]) { expect(e.s.length).toBeGreaterThan(0); for (const s of e.s) expect(ids.has(s), s).toBe(true); } });
  it('SR-03 ogni fonte è usata o spiegata', () => { for (const s of SOURCES) expect(s.n.length).toBeGreaterThan(5); });
  it('SR-03 eventi dentro l’arco e nel periodo di vita del luogo', () => { for (const e of EVENTS) { expect(e.y).toBeGreaterThanOrEqual(Y0); expect(e.y).toBeLessThanOrEqual(Y1); const p = PLACES[e.p]; expect(e.y, e.t).toBeGreaterThanOrEqual(p.a - 100); expect(e.y, e.t).toBeLessThanOrEqual(p.b + 20); } });
  it('SR-04 reperti con luogo valido o provenienza ignota dichiarata', () => { for (const o of OBJECTS) { if (o.p) expect(PLACES[o.p], o.id).toBeTruthy(); else expect(o.prov).toMatch(/ignota/); expect(o.b).toBeGreaterThanOrEqual(o.a); } });
  it('SSR-03 controllo politico', () => { const own = (y: number, lo: number, la: number) => POLITIES[C.ownerAt(C.zonesAt(y), lo, la)]?.n; expect(own(-1274, 32.64, 25.72)).toBe('Egitto'); expect(own(-1600, 31.8, 30.8)).toBe('Hyksos'); expect(own(-1600, 32.64, 25.72)).toBe('Egitto'); expect(own(-700, 32.64, 25.72)).toBe('Kush'); expect(own(-450, 31.2, 29.9)).toBe('Impero persiano'); expect(own(100, 31.2, 29.9)).toBe('Roma'); expect(own(500, 31.2, 29.9)).toBe('Impero d’Oriente'); expect(own(642, 31.2, 29.9)).toBe('Impero d’Oriente'); });
  it('SR-06 tabella progressi completa', () => { for (const t of TECH) expect(t.y).toHaveLength(TECHCOLS.length); });
  it('SSR-05 decodifica base64', () => { expect([...C.decode64('AAEC/w==')]).toEqual([0, 1, 2, 255]); });
});
describe('esplorazione e layout', () => {
  it('SR-07 ogni luogo ha link Wikipedia e Google Maps', () => { expect(Object.keys(L.WIKI).sort()).toEqual(Object.keys(PLACES).sort()); for (const k of Object.keys(PLACES)) for (const l of L.placeLinks(k)) { expect(l.wiki).toMatch(/^https:\/\/(it|en)\.wikipedia\.org\/wiki\/[^ ]+$/); expect(l.maps).toMatch(/query=-?[\d.]+%2C-?[\d.]+$/); } });
  it('SR-07 i sottoluoghi dei reperti esistono', () => { for (const [o, n] of Object.entries(L.OBJSUB)) { const p = OBJECTS.find(x => x.id === o)!.p!; expect(L.placeLinks(p).some(l => l.n === n), o).toBe(true); } });
  it('SR-08 la mappa resta nei limiti', () => { expect(L.clampMap(10, 844, 180)).toBe(120); expect(L.clampMap(9999, 844, 180)).toBe(664); expect(L.clampMap(400, 844, 180)).toBe(400); });
});
describe('piante di città', () => {
  it('SR-09 ogni pianta ha immagine, licenza, luogo e monumenti', () => { expect(K.CITIES).toHaveLength(8); for (const c of K.CITIES) { expect(PLACES[c.id], c.id).toBeTruthy(); expect(existsSync(`assets/plans/${c.id}.webp`), c.id).toBe(true); expect(c.url).toMatch(/^https:\/\/commons/); expect(c.lic.length).toBeGreaterThan(5); expect(c.m.length).toBeGreaterThanOrEqual(4); } });
  it('SR-10 scarto di georeferenziazione sotto 80 m (Tebe 130 m)', () => { for (const c of K.CITIES) expect(K.georef(c).rms, c.id).toBeLessThan(c.id === 'tebe' ? 130 : 80); });
  it('SR-11 tavole aggiuntive allineate sotto 90 m e presenti', () => { for (const c of K.CITIES) { const g = K.georef(c); expect(c.plates.length, c.id).toBeGreaterThan(0); for (const p of c.plates) { expect(K.plateGeo(g, p).rms, p.key).toBeLessThan(90); expect(existsSync(`assets/plans/${p.key}.webp`), p.key).toBe(true); } } });
  it('SR-11 le fasi cambiano la forma della città', () => { for (const c of K.CITIES) { const g = K.georef(c), k = c.ep.map(e => K.shapeAt(c, g, e.y).key + c.m.map(m => +K.monOn(m, e.y)).join('')); expect(new Set(k).size, c.id).toBe(k.length); } });
  it('SR-11 intervalli coerenti e non più numerosi delle geometrie', () => { for (const c of K.CITIES) for (const { s, t } of [{ s: c.s, t: c.t }, ...c.plates.map(p => ({ s: p.s ?? {}, t: p.t ?? {} }))]) for (const [k, v] of Object.entries(t)) { expect(v!.length, c.id + k).toBe((s as Record<string, unknown[]>)[k]?.length); for (const w of v!) if (w && w[1] !== undefined) expect(w[1]).toBeGreaterThan(w[0]); } });
  it('SR-11 tavola giusta per epoca', () => { const f = (i: string) => K.CITIES.find(c => c.id === i)!; expect(K.plateFor(f('roma'), -100)).toBe(1); expect(K.plateFor(f('roma'), 200)).toBe(0); expect(K.plateFor(f('babilonia'), -570)).toBe(1); expect(K.plateFor(f('babilonia'), -1770)).toBe(0); });
  it('SSR-06 trasformazione pixel-metri invertibile', () => { for (const c of K.CITIES) { const g = K.georef(c), q = K.toPix(g, K.toWorld(g, [123, 456])); expect(q[0]).toBeCloseTo(123, 6); expect(q[1]).toBeCloseTo(456, 6); } });
  it('SR-09 monumenti dentro la tavola', () => { for (const c of K.CITIES) { const g = K.georef(c); for (const m of c.m) { const [x, y] = K.monPix(g, m); expect(x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3], c.id + m.n).toBe(true); } } });
  it('SR-09 monumenti nel tempo', () => { const a = K.CITIES.find(c => c.id === 'alessandria')!, f = a.m[0]; expect(K.monOn(f, -300)).toBe(false); expect(K.monOn(f, -100)).toBe(true); });
});

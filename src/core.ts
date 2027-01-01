import { EVENTS, KINGS, OBJECTS, PERIODS, PLACES, POLITIES, Y0, Y1, type Ev, type King, type Obj, type Period, type Reg } from './data';

export const BOUNDS = { l0: -12, l1: 50, b0: 15, b1: 58 };
const KX = Math.cos(36 * Math.PI / 180), CX = 19, CZ = 36.5;
/** SSR-01: equirettangolare con parallelo standard 36° N; 1 unità = 1° di latitudine. */
export const project = (lon: number, lat: number): [number, number] => [(lon - CX) * KX, CZ - lat];
export const unproject = (x: number, z: number): [number, number] => [x / KX + CX, CZ - z];

export const fmtYear = (y: number): string => { const r = Math.round(y); return r <= 0 ? `${Math.max(1, -r)} a.C.` : `${r} d.C.`; };
export const fmtRange = (a: number, b: number): string => a === b ? fmtYear(a) : a < 0 && b < 0 ? `${-a}–${-b} a.C.` : `${fmtYear(a)} – ${fmtYear(b)}`;
export const clampYear = (y: number): number => Math.max(Y0, Math.min(Y1, Math.round(y)));
/** SSR-02: non esiste l'anno zero. */
export const yearsBetween = (a: number, b: number): number => { const d = Math.abs(a - b); return a < 0 && b > 0 || b < 0 && a > 0 ? d - 1 : d; };
export const turnOf = (y: number): number => Math.floor((y - Y0) / 20) + 1;

export const periodAt = (y: number): Period => PERIODS.find(p => y >= p.a && y < p.b) ?? PERIODS[PERIODS.length - 1];
export const kingAt = (y: number): King | undefined => KINGS.find(k => y >= k.a && y <= k.b);

export const WIN = 30;
export const evActive = (e: Ev, y: number): boolean => y >= e.y - WIN && y <= (e.y2 ?? e.y) + WIN;
export const objActive = (o: Obj, y: number): boolean => y >= o.a - (o.a === o.b ? WIN : 0) && y <= o.b + (o.a === o.b ? WIN : 0);
export const evDistance = (e: Ev, y: number): number => y < e.y ? yearsBetween(e.y, y) : y > (e.y2 ?? e.y) ? yearsBetween(y, e.y2 ?? e.y) : 0;
export const nearestEvents = (y: number, reg: Reg, n: number): Ev[] => EVENTS.filter(e => e.reg === reg).sort((a, b) => evDistance(a, y) - evDistance(b, y) || a.y - b.y).slice(0, n).sort((a, b) => a.y - b.y);
export const midYear = (o: Obj): number => clampYear((o.a + o.b) / 2) || -1;
export const STOPS: number[] = [...new Set([...EVENTS.map(e => e.y), Y0, Y1])].sort((a, b) => a - b);
export const nextStop = (y: number, dir: 1 | -1): number => dir > 0 ? STOPS.find(s => s > y) ?? Y1 : [...STOPS].reverse().find(s => s < y) ?? Y0;

/** SSR-03: fasi politiche attive in un anno (estremo finale escluso). */
export interface Zone { k: number; c: [number, number, number][] }
export const zonesAt = (y: number): Zone[] => POLITIES.flatMap((p, k) => { const c = p.ph.filter(h => y >= h.a && y < h.b || h.b === Y1 && y === Y1).flatMap(h => h.c); return c.length ? [{ k, c }] : []; });
export const ownerAt = (zs: Zone[], lon: number, lat: number): number => {
  let best = -1, bd = 1;
  for (const z of zs) for (const [x, y, r] of z.c) { const d = Math.hypot((lon - x) * KX, lat - y) / r; if (d < bd) { bd = d; best = z.k; } }
  return best;
};

/** SSR-04: griglia esagonale con vertice in alto. */
export const HEX = .5, HW = HEX * Math.sqrt(3);
const [X0, ZT] = project(BOUNDS.l0, BOUNDS.b1), [X1, ZB] = project(BOUNDS.l1, BOUNDS.b0);
export const COLS = Math.floor((X1 - X0) / HW), ROWS = Math.floor((ZB - ZT) / (1.5 * HEX));
export const hexCenter = (c: number, r: number): [number, number] => [X0 + HW * (c + .5 + (r & 1) * .5), ZT + HEX * (1 + 1.5 * r)];
export const hexAt = (x: number, z: number): [number, number] => {
  const r0 = Math.round((z - ZT) / HEX / 1.5 - 2 / 3); let b: [number, number] = [0, 0], bd = 1e9;
  for (let r = r0 - 1; r <= r0 + 1; r++) { const c0 = Math.round((x - X0) / HW - .5 - (r & 1) * .5); for (let c = c0 - 1; c <= c0 + 1; c++) { const [hx, hz] = hexCenter(c, r), d = (hx - x) ** 2 + (hz - z) ** 2; if (d < bd) { bd = d; b = [c, r]; } } }
  return b;
};

export const normalize = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const placeObjects = (id: string): Obj[] => OBJECTS.filter(o => o.p === id);
export const placeEvents = (id: string): Ev[] => EVENTS.filter(e => e.p === id).sort((a, b) => a.y - b.y);
export const isBig = (id: string, y: number): boolean => !!PLACES[id].big?.some(([a, b]) => y >= a && y <= b);
/** SSR-05: decodifica il payload base64. */
export const decode64 = (s: string): Uint8Array => { const b = atob(s.trim()), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };

import * as T from 'three';
import { distLine, georef, inPoly, monOn, monPix, plateGeo, shapeAt, toPix, toWorld, type City, type Geo, type Mon, type P2, type Shape } from './cities';
export type CityMode = 'src' | 'map' | 'hex';
const WATER = '#2f6ea8', R = .5, W = R * Math.sqrt(3);
/** Vista di una città: stessa georeferenziazione per pianta storica, mappa ed esagoni. */
export class CityView {
  readonly root = new T.Group(); readonly g: Geo; readonly k: number; private cx: number; private cy: number;
  private src = new T.Group(); private map = new T.Group(); private hex = new T.Group(); private mons: { m: Mon; o: T.Object3D[] }[] = []; private trash: { dispose(): void }[] = []; mode: CityMode = 'src';
  private shape!: Shape; private key = ''; private tiles = new T.Group(); private tileTrash: { dispose(): void }[] = []; private into?: { dispose(): void }[]; private mapTex!: T.CanvasTexture; private plane?: T.Mesh; private pg: Geo; private pbox: [number, number, number, number];
  constructor(readonly c: City, private small: boolean) {
    const [x0, y0, x1, y1] = c.box; this.g = georef(c); this.k = 30 / (Math.max(x1 - x0, y1 - y0) * this.g.mpp);
    [this.cx, this.cy] = toWorld(this.g, [(x0 + x1) / 2, (y0 + y1) / 2]);
    this.pg = this.g; this.pbox = c.box; const plane = (tex: T.Texture): T.Mesh => { tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; const q = ([[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as P2[]).map(p => this.at(p)), geo = this.own(new T.BufferGeometry()); geo.setAttribute('position', new T.Float32BufferAttribute(q.flatMap(([x, z]) => [x, 0, z]), 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); geo.setIndex([0, 2, 1, 1, 2, 3]); return new T.Mesh(geo, this.own(new T.MeshBasicMaterial({ map: this.own(tex), side: T.DoubleSide, fog: false }))); };
    this.shape = c.s; this.mapTex = new T.CanvasTexture(document.createElement('canvas')); this.map.add(plane(this.mapTex)); this.hex.add(this.tiles); for (const m of c.m) { const a = this.model(m), b = this.model(m); b.position.y = .2; b.scale.multiplyScalar(1.25); this.map.add(a); this.hex.add(b); this.mons.push({ m, o: [a, b] }); }
    this.root.add(this.src, this.map, this.hex); this.setMode('src');
  }
  private own<X extends { dispose(): void }>(x: X): X { (this.into ?? this.trash).push(x); return x; }
  /** Mostra una tavola storica: 0 = base, n = tavola aggiuntiva n. */
  setPlate(i: number, img: HTMLImageElement): void {
    if (this.plane) { this.src.remove(this.plane); this.plane.geometry.dispose(); const m = this.plane.material as T.MeshBasicMaterial; m.map?.dispose(); m.dispose(); }
    const p = i ? this.c.plates[i - 1] : undefined; this.pg = p ? plateGeo(this.g, p) : this.g; this.pbox = p ? p.box : this.c.box; const [x0, y0, x1, y1] = this.pbox;
    const t = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; const geo = new T.BufferGeometry(), q = ([[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as P2[]).map(a => this.scene(toWorld(this.pg, a)));
    geo.setAttribute('position', new T.Float32BufferAttribute(q.flatMap(([x, z]) => [x, 0, z]), 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); geo.setIndex([0, 2, 1, 1, 2, 3]); this.plane = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, fog: false })); this.src.add(this.plane);
  }
  /** Ingombro della vista corrente: lati in unità di scena, rotazione residua rispetto allo schermo, centro. */
  frame(): { w: number; h: number; rot: number; at: P2 } { const s = this.mode === 'src', b = s ? this.pbox : this.c.box, g = s ? this.pg : this.g, u = g.mpp * this.k; return { w: (b[2] - b[0]) * u, h: (b[3] - b[1]) * u, rot: s ? 0 : g.rot, at: this.scene(toWorld(g, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])) }; }
  private scene([e, n]: P2): P2 { return [(e - this.cx) * this.k, (this.cy - n) * this.k]; }
  /** pixel della pianta → scena (x est, z sud) */
  at(p: P2): P2 { const [e, n] = toWorld(this.g, p); return [(e - this.cx) * this.k, (this.cy - n) * this.k]; }
  private back([x, z]: P2): P2 { return toPix(this.g, [x / this.k + this.cx, this.cy - z / this.k]); }
  monAt(m: Mon): P2 { return this.at(monPix(this.g, m)); }
  get up(): number { return this.mode === 'src' ? this.pg.rot : 0; }
  setMode(m: CityMode): void { this.mode = m; this.src.visible = m === 'src'; this.map.visible = m === 'map'; this.hex.visible = m === 'hex'; }
  setYear(y: number): void {
    const n = shapeAt(this.c, this.g, y);
    if (n.key !== this.key) { this.key = n.key; this.shape = n.s; this.mapTex.dispose(); this.mapTex.image = this.draw(this.small ? 1800 : 2600); this.mapTex.needsUpdate = true; this.tileTrash.splice(0).forEach(x => x.dispose()); this.tiles.clear(); this.into = this.tileTrash; this.buildHex(); this.into = undefined; }
    for (const { m, o } of this.mons) o.forEach(x => { x.visible = monOn(m, y); });
  }
  dispose(): void { this.tileTrash.forEach(x => x.dispose()); if (this.plane) { this.plane.geometry.dispose(); const m = this.plane.material as T.MeshBasicMaterial; m.map?.dispose(); m.dispose(); } this.trash.forEach(x => x.dispose()); this.root.removeFromParent(); }

  private draw(size: number): HTMLCanvasElement {
    const { c } = this, s = this.shape, [x0, y0, x1, y1] = c.box, k = size / Math.max(x1 - x0, y1 - y0), cv = document.createElement('canvas'); cv.width = Math.round((x1 - x0) * k); cv.height = Math.round((y1 - y0) * k); const x = cv.getContext('2d')!; x.scale(k, k); x.translate(-x0, -y0); x.lineJoin = x.lineCap = 'round';
    const path = (l: P2[], close: boolean): void => { x.beginPath(); l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); if (close) x.closePath(); };
    const fill = (ls: P2[][] | undefined, col: string): void => ls?.forEach(l => { path(l, true); x.fillStyle = col; x.fill(); }), line = (ls: P2[][] | undefined, col: string, w: number, dash: number[] = []): void => ls?.forEach(l => { path(l, false); x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash); x.stroke(); x.setLineDash([]); });
    x.fillStyle = s.land ? WATER : c.ground; x.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (s.land) { s.land.forEach(l => { path(l, true); x.strokeStyle = 'rgba(150,205,220,.35)'; x.lineWidth = 12; x.stroke(); }); fill(s.land, c.ground); }
    fill(s.field, '#8fae59'); fill(s.hill, 'rgba(150,118,78,.42)'); s.hill?.forEach(l => { path(l, true); x.strokeStyle = 'rgba(110,80,48,.5)'; x.lineWidth = 2; x.stroke(); });
    line(s.cliff, 'rgba(120,88,52,.28)', 16); line(s.cliff, 'rgba(110,80,48,.75)', 2);
    line(s.old, '#4c86b0', 3, [9, 7]); fill(s.water, WATER); line(s.river, '#9cc7d6', (s.rw ?? 8) + 3); line(s.river, WATER, s.rw ?? 8); fill(s.isles, '#a9b56b');
    fill(s.fabric, 'rgba(196,120,78,.42)'); line(s.lane, 'rgba(255,248,228,.85)', 2.2); line(s.road, '#8c5a34', 6); line(s.road, '#fff3d2', 4); line(s.wall, '#5a2418', 5.5); line(s.wall, '#c9573b', 3);
    return cv;
  }
  private buildHex(): void {
    const { c } = this, s = this.shape, [x0, y0, x1, y1] = c.box, cells: { x: number; z: number; y: number; col: string }[] = [], houses: number[][] = [], peaks: number[][] = [], trees: number[][] = [];
    const px = 1 / (this.g.mpp * this.k), rad = R * px; let seed = 11; const rnd = (): number => (seed = seed * 16807 % 2147483647) / 2147483647, has = (ls: P2[][] | undefined, p: P2): boolean => !!ls?.some(l => inPoly(p, l)), near = (ls: P2[][] | undefined, p: P2, d: number): boolean => !!ls?.some(l => distLine(p, l) < d);
    const B = ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as P2[]).map(p => this.at(p)), ax = Math.min(...B.map(b => b[0])), bx = Math.max(...B.map(b => b[0])), az = Math.min(...B.map(b => b[1])), bz = Math.max(...B.map(b => b[1]));
    for (let r = 0; az + r * 1.5 * R < bz; r++) for (let q = 0; ax + q * W < bx; q++) {
      const x = ax + (q + (r & 1) * .5) * W, z = az + r * 1.5 * R, p = this.back([x, z]); if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue;
      const isl = has(s.isles, p), wet = !isl && !near(s.dam, p, rad * .95) && (!!s.land && !has(s.land, p) || has(s.water, p) || near(s.river, p, Math.max(rad * .7, (s.rw ?? 0) / 2))); let y = .2, col = c.ground;
      if (wet) { y = 0; col = (q + r) % 4 ? '#3277b4' : '#2c6ca6'; }
      else if (has(s.hill, p) || near(s.cliff, p, rad * .7)) { y = .32; col = '#b39a72'; if (rnd() < .45) peaks.push([x, y, z, .3 + rnd() * .35]); }
      else if (has(s.fabric, p)) { col = near(s.road, p, rad * .8) ? '#efe0b8' : '#d3a47a'; if (!near(s.road, p, rad * .8) && !c.m.some(m => Math.hypot(monPix(this.g, m)[0] - p[0], monPix(this.g, m)[1] - p[1]) < rad * 1.2)) for (let i = 0; i < 4; i++) houses.push([x + (i % 2 - .5) * .36 + (rnd() - .5) * .08, y, z + ((i >> 1) - .5) * .36 + (rnd() - .5) * .08, .7 + rnd() * .7]); }
      else if (near(s.road, p, rad * .75)) col = '#efe0b8';
      else if (isl || has(s.field, p)) { col = '#7fae48'; if (rnd() < .5) trees.push([x + (rnd() - .5) * .5, y, z + (rnd() - .5) * .5, 1]); }
      else if (c.ground < '#d' && rnd() < .3) trees.push([x + (rnd() - .5) * .5, y, z + (rnd() - .5) * .5, 1]);
      cells.push({ x, z, y, col });
    }
    const m4 = new T.Matrix4(), q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
    const inst = (g: T.BufferGeometry, col: string, at: number[][]): T.InstancedMesh => { const m = this.own(new T.InstancedMesh(this.own(g), this.own(new T.MeshLambertMaterial({ color: col, flatShading: true })), Math.max(1, at.length))); m.count = at.length; at.forEach((a, i) => m.setMatrixAt(i, m4.compose(P.set(a[0], a[1], a[2]), q, S.setScalar(a[3] ?? 1)))); this.tiles.add(m); return m; };
    const t = inst(new T.CylinderGeometry(R * .97, R * .99, .6, 6).translate(0, -.3, 0), '#fff', cells.map(h => [h.x, h.y, h.z])); cells.forEach((h, i) => t.setColorAt(i, C.set(h.col).offsetHSL(0, 0, (rnd() - .5) * .02)));
    inst(new T.BoxGeometry(.2, .16, .2).translate(0, .08, 0), '#f0e2c6', houses); inst(new T.BoxGeometry(.22, .03, .22).translate(0, .17, 0), c.ground > '#d' ? '#d9bd86' : '#b9583a', houses); inst(new T.ConeGeometry(.4, .8, 5).translate(0, .38, 0), '#94836b', peaks); inst(new T.ConeGeometry(.1, .3, 5).translate(0, .15, 0), '#3f7a3c', trees);
    // mura: blocchi lungo il tracciato
    const wb: number[][] = []; for (const l of s.wall ?? []) for (let i = 1; i < l.length; i++) { const a = this.at(l[i - 1]), b = this.at(l[i]), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .24)); for (let j = 0; j < n; j++) wb.push([a[0] + (b[0] - a[0]) * j / n, .2, a[1] + (b[1] - a[1]) * j / n, j % 4 ? 1 : 1.35]); }
    inst(new T.BoxGeometry(.2, .22, .2).translate(0, .11, 0), '#b9583a', wb);
  }
  private model(m: Mon): T.Object3D {
    const g = new T.Group(), [x, z] = this.monAt(m); g.position.set(x, 0, z); const col = m.eg ? '#eac467' : '#f4ead6';
    const add = (geo: T.BufferGeometry, c = col, px = 0, py = 0, pz = 0): T.Mesh => { const o = new T.Mesh(this.own(geo), this.own(new T.MeshLambertMaterial({ color: c, flatShading: true }))); o.position.set(px, py, pz); g.add(o); return o; }, box = (w: number, h: number, d: number): T.BufferGeometry => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    switch (m.k) {
      case 'piramide': { const real = this.c.id === 'giza' ? 230 * this.k * (m.y === -2440 ? .47 : m.y === -2450 ? .94 : 1) : .6; if (this.c.id === 'babilonia') for (let i = 0; i < 4; i++) add(box(.7 - i * .15, .16, .7 - i * .15), '#c9905a', 0, i * .16); else add(new T.ConeGeometry(real / Math.SQRT2, real * .62, 4).rotateY(Math.PI / 4).translate(0, real * .31, 0)); break; }
      case 'tempio': if (this.c.id === 'tebe' || this.c.id === 'amarna' || this.c.id === 'giza') { add(box(.24, .32, .12), col, -.16); add(box(.24, .32, .12), col, .16); add(box(.44, .16, .5), '#dcae58', 0, 0, .3); } else { add(box(.6, .06, .4)); for (const sx of [-.24, -.08, .08, .24]) for (const sz of [-.14, .14]) add(new T.CylinderGeometry(.03, .035, .24, 6).translate(0, .18, 0), '#fff8ea', sx, 0, sz); add(box(.6, .06, .4), '#c8694a', 0, .3); } break;
      case 'teatro': (add(new T.CylinderGeometry(.3, .24, .2, 18, 1, true).translate(0, .1, 0)).material as T.Material).side = T.DoubleSide; break;
      case 'porta': add(box(.13, .42, .16), col, -.15); add(box(.13, .42, .16), col, .15); add(box(.2, .1, .14), col, 0, .24); break;
      case 'faro': add(box(.26, .42, .26)); add(new T.CylinderGeometry(.09, .1, .28, 8).translate(0, .56, 0)); add(new T.SphereGeometry(.09, 8, 6), '#ff8a2b', 0, .74); break;
      case 'colonna': add(box(.2, .05, .2)); add(new T.CylinderGeometry(.045, .055, .55, 8).translate(0, .3, 0), '#c9805a'); break;
      case 'sfinge': add(box(.18, .1, .42)); add(box(.13, .2, .14), col, 0, .08, .0); break;
      case 'tomba': add(box(.34, .13, .24)); add(box(.08, .09, .02), '#3a2418', 0, 0, .13); break;
      case 'piazza': add(box(.5, .03, .32), '#fff3d6'); break;
      default: add(box(.5, .18, .34)); add(box(.2, .14, .16), '#dcae58', 0, .18);
    }
    return g;
  }
}

import * as T from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { BOUNDS, COLS, HEX, HW, ROWS, hexCenter, isBig, ownerAt, project, unproject, zonesAt } from './core';
import { PLACES, POLITIES } from './data';
import { CityView, type CityMode } from './cityview';
import type { City } from './cities';

export interface Assets { land: number[][][]; lakes: number[][][]; rivers: [string, number[]][]; height: HTMLImageElement; biome: HTMLImageElement }
export type Mode = 'geo' | 'hex';
const { l0, l1, b0, b1 } = BOUNDS, LW = l1 - l0, LH = b1 - b0;
const SEA = '#1d4f8f', ZV = 2.6;
const mk = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: w < 1100 })!]; };

export class MapScene {
  readonly camera = new T.PerspectiveCamera(42, 1, .1, 200);
  readonly controls: MapControls;
  private r: T.WebGLRenderer; private s = new T.Scene(); private geo = new T.Group(); private hex = new T.Group();
  private hm: Uint8ClampedArray; private hw: number; private hh: number; private mask: Uint8ClampedArray; private bio: Uint8ClampedArray;
  private ov!: CanvasRenderingContext2D; private ovTex!: T.CanvasTexture; private clip!: HTMLCanvasElement;
  private tiles!: T.InstancedMesh; private tile: { lon: number; lat: number; sea: boolean; base: T.Color; y: number }[] = [];
  private borders = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  private built = new Map<string, { g: T.Object3D; on: (y: number) => boolean }>();
  private key = ''; private dirty = true; mode: Mode = 'geo'; city?: CityView; private saved?: [T.Vector3, T.Vector3]; onFrame: () => void = () => {};
  private fly?: { t: number; d: number; a: T.Vector3; b: T.Vector3; ca: T.Vector3; cb: T.Vector3 };

  constructor(private el: HTMLElement, A: Assets, private reduced: boolean) {
    this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.domElement.setAttribute('aria-hidden', 'true'); el.prepend(this.r.domElement);
    this.s.background = new T.Color(SEA); this.s.fog = new T.Fog(SEA, 46, 95);
    const sun = new T.DirectionalLight('#fff3dc', 2.5); sun.position.set(-14, 20, -12); this.s.add(sun, new T.HemisphereLight('#dfeaff', '#b08a58', 1.5), this.geo, this.hex);
    const rd = (im: HTMLImageElement) => { const [, x] = mk(im.width, im.height); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data; };
    this.hm = rd(A.height); this.hw = A.height.width; this.hh = A.height.height; this.bio = rd(A.biome);
    const [mc, mx] = mk(620, 430); this.path(mx, A.land); mx.fillStyle = '#fff'; mx.fill('evenodd'); this.mask = mx.getImageData(0, 0, 620, 430).data;
    this.buildGeo(A); this.buildHex(A); void mc;
    this.controls = new MapControls(this.camera, this.r.domElement);
    Object.assign(this.controls, { enableDamping: !reduced, dampingFactor: .12, minDistance: 2.2, maxDistance: 62, maxPolarAngle: 1.15, screenSpacePanning: false });
    this.controls.addEventListener('change', () => { const t = this.controls.target; if (this.city) { t.x = T.MathUtils.clamp(t.x, -20, 20); t.z = T.MathUtils.clamp(t.z, -20, 20); t.y = 0; this.dirty = true; return; } const [ax, az] = project(l0, b1), [bx, bz] = project(l1, b0); t.x = T.MathUtils.clamp(t.x, ax, bx); t.z = T.MathUtils.clamp(t.z, az, bz); t.y = 0; this.dirty = true; });
    this.controls.addEventListener('start', () => { this.fly = undefined; });
    new ResizeObserver(() => this.resize()).observe(el); this.resize(); this.view(30.8, 27.2, 15, true); this.loop();
  }
  private path(x: CanvasRenderingContext2D, polys: number[][][]): void {
    const sx = x.canvas.width / LW, sy = x.canvas.height / LH; x.beginPath();
    for (const rs of polys) for (const p of rs) { for (let i = 0; i < p.length; i += 2) { const X = (p[i] / 1e3 - l0) * sx, Y = (b1 - p[i + 1] / 1e3) * sy; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); }
  }
  private line(x: CanvasRenderingContext2D, p: number[]): void { const sx = x.canvas.width / LW, sy = x.canvas.height / LH; x.beginPath(); for (let i = 0; i < p.length; i += 2) { const X = (p[i] / 1e3 - l0) * sx, Y = (b1 - p[i + 1] / 1e3) * sy; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
  private isLand(lon: number, lat: number): boolean { const x = Math.round((lon - l0) / LW * 620), y = Math.round((b1 - lat) / LH * 430); return x >= 0 && y >= 0 && x < 620 && y < 430 && this.mask[(y * 620 + x) * 4 + 3] > 128; }
  private h(lon: number, lat: number): number {
    const u = T.MathUtils.clamp((lon - l0) / LW * this.hw - .5, 0, this.hw - 1.001), v = T.MathUtils.clamp((b1 - lat) / LH * this.hh - .5, 0, this.hh - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, q = (a: number, b: number) => this.hm[(b * this.hw + a) * 4];
    return ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) / 255;
  }
  ground(lon: number, lat: number): number { return this.mode === 'geo' ? this.h(lon, lat) * ZV : .32; }

  private buildGeo(A: Assets): void {
    const big = Math.min(this.r.capabilities.maxTextureSize, innerWidth < 800 ? 3072 : 4096), H = Math.round(big * LH / LW), k = big / LW, [c, x] = mk(big, H);
    x.fillStyle = SEA; x.fillRect(0, 0, big, H);
    x.lineJoin = x.lineCap = 'round'; this.path(x, A.land);
    for (const [w, a] of [[1.1, .1], [.6, .14], [.25, .2]] as const) { x.strokeStyle = `rgba(110,185,205,${a})`; x.lineWidth = w * k; x.stroke(); }
    x.save(); this.path(x, A.land); x.clip('evenodd'); x.drawImage(A.biome, 0, 0, big, H); x.globalCompositeOperation = 'soft-light'; x.fillStyle = 'rgba(255,244,222,.75)'; x.fillRect(0, 0, big, H); x.globalCompositeOperation = 'source-over';
    x.fillStyle = 'rgba(250,240,200,.2)'; x.fillRect(0, 0, big, H);
    const N = A.rivers.filter(r => r[0] === 'N').map(r => r[1]);
    // fascia coltivata della valle e del Delta: larghezza schematica
    for (const [w, a] of [[.34, .3], [.2, .75]] as const) { x.strokeStyle = `rgba(86,128,52,${a})`; x.lineWidth = w * k; N.forEach(p => this.line(x, p)); }
    x.fillStyle = 'rgba(86,128,52,.72)'; x.beginPath(); ([[31.2, 30.05], [30.0, 31.1], [30.4, 31.45], [31.1, 31.6], [31.9, 31.5], [32.3, 31.1], [31.9, 30.6]] as const).forEach(([a, b], i) => { const X = (a - l0) * k, Y = (b1 - b) * k; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.fill();
    x.beginPath(); x.ellipse((30.7 - l0) * k, (b1 - 29.35) * k, .32 * k, .2 * k, 0, 0, 7); x.fill();
    x.strokeStyle = '#3f86b8'; x.lineWidth = .045 * k; A.rivers.forEach(([t, p]) => { if (t !== 'N') this.line(x, p); });
    x.strokeStyle = '#2b72b4'; x.lineWidth = .07 * k; N.forEach(p => this.line(x, p));
    this.path(x, A.lakes); x.fillStyle = '#2f76ad'; x.fill(); x.restore();
    this.path(x, A.land); x.strokeStyle = 'rgba(40,30,20,.55)'; x.lineWidth = .022 * k; x.stroke();
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    const W = project(l1, 0)[0] - project(l0, 0)[0], g = new T.PlaneGeometry(W, LH, 350, 244).rotateX(-Math.PI / 2); g.translate((project(l0, 0)[0] + project(l1, 0)[0]) / 2, 0, project(0, (b0 + b1) / 2)[1]);
    const p = g.attributes.position as T.BufferAttribute; for (let i = 0; i < p.count; i++) { const [lo, la] = unproject(p.getX(i), p.getZ(i)); p.setY(i, this.h(lo, la) * ZV); }
    g.computeVertexNormals(); this.geo.add(new T.Mesh(g, new T.MeshLambertMaterial({ map: tex })));
    const [oc, ox] = mk(1024, 710); this.ov = ox; this.clip = mk(1024, 710)[0]; const cx = this.clip.getContext('2d')!; this.path(cx, A.land); cx.fill('evenodd');
    this.ovTex = new T.CanvasTexture(oc); this.ovTex.colorSpace = T.SRGBColorSpace;
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.ovTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.renderOrder = 1; this.geo.add(o);
  }

  private buildHex(A: Assets): void {
    const g = new T.CylinderGeometry(HEX * .97, HEX * .99, 1, 6).translate(0, -.5, 0), n = COLS * ROWS, m4 = new T.Matrix4(), q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3();
    this.tiles = new T.InstancedMesh(g, new T.MeshLambertMaterial({ flatShading: true }), n);
    const nile = new Set<number>(), near = (lon: number, lat: number, r: number) => A.rivers.some(([t, p]) => { if (t !== 'N') return false; for (let i = 0; i < p.length; i += 2) if (Math.hypot((p[i] / 1e3 - lon) * .81, p[i + 1] / 1e3 - lat) < r) return true; return false; });
    const peaks: [number, number, number, number][] = [], trees: [number, number, number][] = [], palms: [number, number, number][] = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, [x, z] = hexCenter(c, r), [lon, lat] = unproject(x, z); let l = 0, hh = 0;
      for (const [a, b] of [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28], [.2, .2], [-.2, -.2]]) { if (this.isLand(lon + a / .81, lat + b)) l++; hh = Math.max(hh, this.h(lon + a, lat + b)); }
      const sea = l < 3, base = new T.Color(); let y = 0;
      if (sea) { base.set(l ? '#3d86b5' : '#2a66a6'); if (!l && (c * 7 + r * 13) % 5 === 0) base.offsetHSL(0, 0, .012); }
      else {
        const bx = Math.min(619, (lon - l0) / LW * 620 | 0), by = Math.min(429, (b1 - lat) / LH * 430 | 0), k = (by * 620 + bx) * 4, R = this.bio[k], G = this.bio[k + 1], B = this.bio[k + 2], br = (R + G + B) / 3; y = .2;
        if (lon > 29 && lon < 35 && near(lon, lat, .36)) { nile.add(i); base.set('#6fa53f'); if (rnd() < .7) palms.push([x + (rnd() - .5) * .5, y, z + (rnd() - .5) * .5]); }
        else if (hh > .33) { base.set('#a39b8f'); y = .3; peaks.push([x, y, z, .45 + hh * .7]); }
        else if (br > 118) base.set(lat > 37 ? '#cdb877' : '#e9cf8f');
        else if (br > 84) base.set(lat > 36 ? '#b5b665' : '#d8c07d');
        else if (G >= R - 4 && lat > 40 || br < 62) { base.set('#5f9148'); for (let t = 0; t < 2; t++) if (rnd() < .6) trees.push([x + (rnd() - .5) * .6, y, z + (rnd() - .5) * .6]); }
        else base.set('#93ad55');
        if (hh > .2 && hh <= .33) { y = .28; base.offsetHSL(-.01, -.05, -.04); }
        base.offsetHSL(0, 0, (rnd() - .5) * .025);
      }
      this.tile.push({ lon, lat, sea, base, y }); this.tiles.setMatrixAt(i, m4.compose(P.set(x, y, z), q, S.set(1, .7, 1))); this.tiles.setColorAt(i, base);
    }
    const inst = (geo: T.BufferGeometry, col: string, at: number[][], h = 1) => { const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: col, flatShading: true }), at.length); at.forEach((a, i) => m.setMatrixAt(i, m4.compose(P.set(a[0], a[1], a[2]), q, S.setScalar(a[3] ?? h)))); this.hex.add(m); };
    inst(new T.ConeGeometry(.42, .9, 5).translate(0, .42, 0), '#8d8478', peaks); inst(new T.ConeGeometry(.17, .36, 5).translate(0, .82, 0), '#f6f6f2', peaks.filter(p => p[3] > .78));
    inst(new T.ConeGeometry(.11, .3, 5).translate(0, .17, 0), '#35703d', trees); inst(new T.CylinderGeometry(.012, .02, .22, 4).translate(0, .1, 0), '#7a5a35', palms); inst(new T.ConeGeometry(.1, .06, 6, 1, true).translate(0, .22, 0), '#3f7f37', palms);
    const L = new T.MeshLambertMaterial({ color: '#3f8fd0' }); // il Nilo come nastro sopra gli esagoni
    for (const [t, p] of A.rivers) if (t === 'N' || p.length > 60) { const pts: T.Vector3[] = []; for (let i = 0, e = p.length - 2, st = t === 'N' ? 8 : 6; i <= e; i = i < e ? Math.min(i + st, e) : e + 2) { const [x, z] = project(p[i] / 1e3, p[i + 1] / 1e3); pts.push(new T.Vector3(x, .25, z)); } if (pts.length > 2) this.hex.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, t === 'N' ? .075 : .03, 5).scale(1, 1, 1), L)); }
    this.hex.add(this.tiles, this.borders); this.borders.frustumCulled = false; this.hex.visible = false; this.wonders();
  }

  private mesh(g: T.BufferGeometry, c: string, x = 0, y = 0, z = 0): T.Mesh { const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: c, flatShading: true })); m.position.set(x, y, z); return m; }
  private wonders(): void {
    const box = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), pyr = (r: number, h: number) => new T.ConeGeometry(r, h, 4).rotateY(Math.PI / 4).translate(0, h / 2, 0);
    const add = (k: string, lon: number, lat: number, on: (y: number) => boolean, ...m: T.Object3D[]) => { const g = new T.Group(), [x, z] = project(lon, lat); g.position.set(x, .2, z); g.add(...m); this.hex.add(g); this.built.set(k, { g, on }); };
    const since = (a: number, b = 1e4) => (y: number) => y >= a && y < b;
    add('giza', 30.35, 29.75, since(-2490), this.mesh(pyr(.34, .44), '#f0dfae'), this.mesh(pyr(.27, .36), '#e6d29c', .36, 0, .22), this.mesh(pyr(.16, .2), '#dcc68c', .6, 0, .42));
    add('djoser', 30.5, 29.1, since(-2570), ...[0, 1, 2, 3].map(i => this.mesh(box(.34 - i * .08, .07, .3 - i * .07), '#e2cc96', 0, i * .07)));
    const cols = (n: number, r: number, h: number, c: string) => Array.from({ length: n }, (_, i) => this.mesh(new T.CylinderGeometry(.03, .035, h, 6).translate(0, h / 2, 0), c, (i - (n - 1) / 2) * r, 0, .08));
    add('karnak', 33.4, 25.9, since(-1480), this.mesh(box(.2, .3, .09), '#dcb878', -.15), this.mesh(box(.2, .3, .09), '#dcb878', .15), this.mesh(box(.045, .42, .045), '#c9805a', -.3, 0, .22), this.mesh(box(.045, .42, .045), '#c9805a', .3, 0, .22));
    add('simbel', 31.1, 22.6, since(-1260), this.mesh(box(.5, .3, .16), '#c99a60'), ...[-.17, -.06, .06, .17].map(x => this.mesh(box(.07, .22, .08), '#e0b478', x, 0, .1)));
    add('faro', 29.5, 31.35, since(-280), this.mesh(box(.17, .26, .17), '#f3ecdc'), this.mesh(box(.1, .2, .1), '#f3ecdc', 0, .26), this.mesh(new T.SphereGeometry(.06, 8, 6), '#ffb02e', 0, .5));
    add('henge', -1.8, 51.2, since(-2500), ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, m = this.mesh(box(.14, .22, .06), '#aaa79f', Math.cos(a) * .27, 0, Math.sin(a) * .27); m.rotation.y = Math.PI / 2 - a; return m; }));
    add('malta', 14.3, 36.05, since(-3600), this.mesh(box(.34, .12, .22), '#d9c08e'), this.mesh(box(.08, .2, .08), '#cbb07c', -.13), this.mesh(box(.08, .2, .08), '#cbb07c', .13));
    add('nuraghe', 9, 39.9, since(-1600), this.mesh(new T.CylinderGeometry(.13, .2, .34, 9).translate(0, .17, 0), '#8f8577'), this.mesh(new T.CylinderGeometry(.08, .12, .2, 8).translate(0, .1, 0), '#7f7668', .24));
    add('partenone', 23.7, 38.4, since(-435), this.mesh(box(.5, .05, .3), '#eee6d4'), ...cols(5, .1, .22, '#f5efe2'), ...cols(5, .1, .22, '#f5efe2').map(m => (m.position.z = -.08, m)), this.mesh(box(.5, .05, .28), '#eee6d4', 0, .27));
    add('colosseo', 12.9, 42.1, since(80), this.mesh(new T.CylinderGeometry(.24, .26, .2, 14, 1, true).translate(0, .1, 0), '#e3cfa6'));
    add('ziggurat', 46.3, 31.3, since(-2100), ...[0, 1, 2].map(i => this.mesh(box(.42 - i * .13, .1, .34 - i * .1), '#c08a55', 0, i * .1)));
    add('creta', 24.8, 35.2, since(-1900, -1350), this.mesh(box(.36, .1, .24), '#e9d9b8'), this.mesh(box(.2, .1, .18), '#c94f3a', .05, .1));
    for (const [k, p] of Object.entries(PLACES)) {
      const g = new T.Group(), [x, z] = project(p.lon, p.lat); g.position.set(x, .2, z); const big = new T.Group(), roof = p.reg === 'X' ? '#b5573b' : '#d9bd86', wall = p.reg === 'X' ? '#efe3cd' : '#e9d6ad';
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + i * .025, h = .07 + (i * 7 % 5) * .018, H = new T.Group(); H.add(this.mesh(box(.085, h, .085), wall), this.mesh(p.reg === 'X' ? pyr(.075, .05) : box(.09, .015, .09), roof, 0, h)); H.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); (i < 4 ? g : big).add(H); }
      g.add(big); g.userData.big = big; g.userData.id = k; this.hex.add(g); this.built.set('c:' + k, { g, on: y => y >= p.a && y <= p.b });
    }
  }

  setYear(y: number): void {
    this.city?.setYear(y);
    for (const { g, on } of this.built.values()) { g.visible = on(y); if (g.userData.big) (g.userData.big as T.Object3D).visible = isBig(g.userData.id as string, y); }
    const zs = zonesAt(y), key = JSON.stringify(zs) + this.mode; this.dirty = true; if (key === this.key) return; this.key = key;
    if (this.mode === 'geo') {
      const x = this.ov, k = 1024 / LW; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 1024, 710);
      for (const z of zs) { const [t, tx] = mk(205, 142); tx.scale(.2, .2); tx.fillStyle = POLITIES[z.k].col; for (const [lo, la, r] of z.c) { tx.beginPath(); tx.ellipse((lo - l0) * k, (b1 - la) * k, r * k / .81, r * k, 0, 0, 7); tx.fill(); } x.globalAlpha = .52; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, 1024, 710); x.globalAlpha = 1; /* sfumato senza ctx.filter, assente in Safari */ }
      x.globalCompositeOperation = 'destination-in'; x.drawImage(this.clip, 0, 0); this.ovTex.needsUpdate = true;
    } else {
      const own = this.tile.map(t => t.sea ? -1 : ownerAt(zs, t.lon, t.lat)), c = new T.Color(), pc = POLITIES.map(p => new T.Color(p.col)), pos: number[] = [], col: number[] = [];
      this.tile.forEach((t, i) => {
        c.copy(t.base); const o = own[i]; if (o >= 0) c.lerp(pc[o], .42); this.tiles.setColorAt(i, c); if (o < 0) return;
        const q = i % COLS, r = i / COLS | 0, [x, z] = hexCenter(q, r), odd = r & 1;
        const nb: [number, number][] = [[q + 1, r], [q + odd, r + 1], [q - 1 + odd, r + 1], [q - 1, r], [q - 1 + odd, r - 1], [q + odd, r - 1]];
        nb.forEach(([a, b], e) => {
          if (a >= 0 && b >= 0 && a < COLS && b < ROWS && own[b * COLS + a] === o) return;
          const an = e * Math.PI / 3, f = (s: number, R: number): [number, number, number] => [x + Math.cos(an + s) * R, t.y + .015, z + Math.sin(an + s) * R], h = Math.PI / 6, A = f(-h, HEX * .96), B = f(h, HEX * .96), C = f(-h, HEX * .8), D = f(h, HEX * .8);
          pos.push(...A, ...B, ...C, ...B, ...D, ...C); for (let j = 0; j < 6; j++) col.push(pc[o].r, pc[o].g, pc[o].b);
        });
      });
      this.tiles.instanceColor!.needsUpdate = true; this.borders.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); this.borders.geometry = g; void HW;
    }
  }
  setMode(m: Mode, y: number): void { this.mode = m; this.geo.visible = !this.city && m === 'geo'; this.hex.visible = !this.city && m === 'hex'; this.setYear(y); }
  /** Inquadra un punto; span = gradi di latitudine visibili circa. */
  view(lon: number, lat: number, span: number, now = false): void {
    const [x, z] = project(lon, lat), a = this.camera.aspect, d = span / 2 / Math.tan(21 * Math.PI / 180) * Math.max(1, .95 / a), b = new T.Vector3(x, 0, z), cb = new T.Vector3(x, d * .86, z + d * .5);
    if (now || this.reduced) { this.controls.target.copy(b); this.camera.position.copy(cb); this.controls.update(); this.dirty = true; return; }
    this.fly = { t: performance.now(), d: 1100, a: this.controls.target.clone(), b, ca: this.camera.position.clone(), cb };
  }
  openCity(c: City, img: HTMLImageElement, plate: number, y: number, m: CityMode): void {
    if (!this.city) this.saved = [this.controls.target.clone(), this.camera.position.clone()]; this.city?.dispose(); this.city = new CityView(c, innerWidth < 800); this.city.setPlate(plate, img); this.s.add(this.city.root); this.geo.visible = this.hex.visible = false; this.fly = undefined; this.cityMode(m); this.city.setYear(y);
  }
  cityPlate(i: number, img: HTMLImageElement): void { this.city?.setPlate(i, img); if (this.city?.mode === 'src') this.frameCity(); this.dirty = true; }
  cityMode(m: CityMode): void { this.city?.setMode(m); this.frameCity(); }
  /** Inquadra la pianta: la fonte resta dritta come nella tavola, le altre viste hanno il nord in alto. */
  frameCity(to?: [number, number], span?: number): void {
    const v = this.city!, f = v.frame(), A = v.up, co = Math.abs(Math.cos(f.rot)), si = Math.abs(Math.sin(f.rot)), w = f.w * co + f.h * si, h = f.w * si + f.h * co, t = 2 * Math.tan(21 * Math.PI / 180), H = this.el.clientHeight, top = 88, bot = H > 330 ? 56 : 10, use = Math.max(.45, (H - top - bot) / H), d = span ? span / t : Math.max(h / t * (v.mode === 'src' ? 1.02 : .93) / use, w / t / this.camera.aspect * 1.02), e = v.mode === 'src' ? .02 : .5;
    let at = to ?? f.at; if (!span) { const sh = (top - bot) / 2 / H * d * t; at = [at[0] - Math.sin(A) * sh, at[1] - Math.cos(A) * sh]; } this.fly = undefined; this.controls.target.set(at[0], 0, at[1]); const r = d * Math.sin(e), dx = Math.sin(A) * r, dz = Math.cos(A) * r; this.camera.position.set(at[0] + dx, d * Math.cos(e), at[1] + dz); this.controls.update(); this.dirty = true;
  }
  closeCity(y: number): void { if (!this.city) return; this.city.dispose(); this.city = undefined; this.key = ''; if (this.saved) { this.controls.target.copy(this.saved[0]); this.camera.position.copy(this.saved[1]); this.controls.update(); } this.setMode(this.mode, y); }
  get heading(): number { return this.controls.getAzimuthalAngle(); }
  at(x: number, z: number, h = 0): { x: number; y: number; v: boolean } { const p = new T.Vector3(x, h, z).project(this.camera); return { x: (p.x + 1) / 2 * this.el.clientWidth, y: (1 - p.y) / 2 * this.el.clientHeight, v: p.z < 1 && Math.abs(p.x) < 1.02 && Math.abs(p.y) < 1.02 }; }
  screen(lon: number, lat: number): { x: number; y: number; v: boolean } { const [x, z] = project(lon, lat), p = new T.Vector3(x, this.ground(lon, lat), z).project(this.camera); return { x: (p.x + 1) / 2 * this.el.clientWidth, y: (1 - p.y) / 2 * this.el.clientHeight, v: p.z < 1 && Math.abs(p.x) < 1.02 && Math.abs(p.y) < 1.02 }; }
  get distance(): number { return this.camera.position.distanceTo(this.controls.target); }
  private resize(): void { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.r.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.r.render(this.s, this.camera); this.onFrame(); }
  touch(): void { this.dirty = true; }
  private loop = (): void => {
    requestAnimationFrame(this.loop);
    if (this.fly) { const f = this.fly, t = Math.min(1, (performance.now() - f.t) / f.d), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; this.controls.target.lerpVectors(f.a, f.b, e); this.camera.position.lerpVectors(f.ca, f.cb, e); this.camera.position.y += Math.sin(e * Math.PI) * f.a.distanceTo(f.b) * .25; if (t === 1) this.fly = undefined; this.dirty = true; }
    this.controls.update(); if (!this.dirty) return; this.dirty = false; this.r.render(this.s, this.camera); this.onFrame();
  };
}

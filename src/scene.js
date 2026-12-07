// ============================================================
// SCENE 3D — diorama low-poly KBS (Three.js r160)
// Catatan Flutter: file ini bisa dipakai apa adanya di dalam WebView
// (webview_flutter / HtmlElementView di Flutter Web) lewat JS bridge.
// ============================================================

// Slot model GLB hasil AI (Meshy/Tripo/Higgsfield). Isi URL relatif, mis. "assets/models/komodo.glb".
// Jika terisi, model ini menggantikan hewan procedural di peta dan di viewer 3D.
const GLB_SLOTS = { komodo: null, harimau: null, gajah: null, jerapah: null, orangutan: null, monyet: null };

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let RAND = mulberry32(1916);
const rr = (a, b) => a + (b - a) * RAND();
const pick = (arr) => arr[Math.floor(RAND() * arr.length)];
const TAU = Math.PI * 2;

const VCMAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 });
const WINMAT = new THREE.MeshStandardMaterial({ color: 0x2c4352, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.35, flatShading: true });
const NEONMAT = new THREE.MeshStandardMaterial({ color: 0x1b1530, emissive: 0x5ef2ff, emissiveIntensity: 0.6, roughness: 0.4, flatShading: true });

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl5: new THREE.CylinderGeometry(1, 1, 1, 5), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8), cyl12: new THREE.CylinderGeometry(1, 1, 1, 12), cyl20: new THREE.CylinderGeometry(1, 1, 1, 20),
  cone4: new THREE.ConeGeometry(1, 1, 4), cone5: new THREE.ConeGeometry(1, 1, 5), cone6: new THREE.ConeGeometry(1, 1, 6), cone8: new THREE.ConeGeometry(1, 1, 8),
  ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1), dod: new THREE.DodecahedronGeometry(1, 0),
  oct: new THREE.OctahedronGeometry(1, 0),
  sph: new THREE.SphereGeometry(1, 8, 6), hemi: new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2),
  cap: new THREE.CapsuleGeometry(1, 1, 2, 7),
  torus: new THREE.TorusGeometry(1, 0.07, 4, 28), halfTorus: new THREE.TorusGeometry(1, 0.22, 5, 18, Math.PI),
};

function bake(geo, color, jitter = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const c = new THREE.Color(color);
  if (jitter) c.offsetHSL((RAND() - 0.5) * jitter * 0.15, 0, (RAND() - 0.5) * jitter);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
function bakeByNormal(geo, top, side, bottom = side) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.computeVertexNormals();
  const ct = new THREE.Color(top), cs = new THREE.Color(side), cb = new THREE.Color(bottom);
  const nrm = g.attributes.normal, n = nrm.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    const ny = (nrm.getY(i) + nrm.getY(i + 1) + nrm.getY(i + 2)) / 3;
    const c = ny > 0.55 ? ct : ny < -0.55 ? cb : cs;
    for (let k = 0; k < 3; k++) { arr[(i + k) * 3] = c.r; arr[(i + k) * 3 + 1] = c.g; arr[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

class Kit {
  constructor() { this.g = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, jitter = 0) {
    const b = bake(geo, color, jitter);
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    b.applyMatrix4(_m); this.g.push(b); return this;
  }
  raw(g, matrix) { if (matrix) g.applyMatrix4(matrix); this.g.push(g); return this; }
  // shorthand: box/cyl/cone/ball centred at (x,y,z) with size
  box(c, x, y, z, w, h, d, ry = 0, j = 0) { return this.add(GEO.box, c, x, y, z, 0, ry, 0, w, h, d, j); }
  cyl(c, x, y, z, r, h, seg = 8, ry = 0, rt) { const g = rt !== undefined ? new THREE.CylinderGeometry(rt, r, 1, seg) : GEO['cyl' + seg] || GEO.cyl8; return this.add(g, c, x, y, z, 0, ry, 0, rt !== undefined ? 1 : r, h, rt !== undefined ? 1 : r); }
  cone(c, x, y, z, r, h, seg = 6, ry = 0) { return this.add(GEO['cone' + seg] || GEO.cone6, c, x, y, z, 0, ry, 0, r, h, r); }
  ball(c, x, y, z, sx, sy = sx, sz = sx, geo = GEO.ico, j = 0) { return this.add(geo, c, x, y, z, 0, 0, 0, sx, sy, sz, j); }
  mesh(mat = VCMAT, shadow = true) {
    if (!this.g.length) return new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries(this.g, false), mat);
    m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}

// ---------- geometry utils ----------
const W = DATA.world;
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if (((zi > p[1]) != (zj > p[1])) && (p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi)) c = !c; } return c; }
function segDist(p, a, b) { const vx = b[0] - a[0], vz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vz)); }
function inLake(p, pad = 0) { return W.lakes.some(l => ((p[0] - l.c[0]) / (l.rx + pad)) ** 2 + ((p[1] - l.c[1]) / (l.rz + pad)) ** 2 < 1); }
function lakeOutline(l, scale = 1, seg = 44) {
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, f = (1 + 0.045 * Math.sin(3 * a + l.c[0]) + 0.03 * Math.sin(5 * a + 1.3)) * scale;
    pts.push(new THREE.Vector2(l.c[0] + Math.cos(a) * l.rx * f, -(l.c[1] + Math.sin(a) * l.rz * f)));
  }
  return pts;
}
function flatShapeGeo(shape, y) { const g = new THREE.ShapeGeometry(shape, 6); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
const NODES = DATA.nodes;
const EDGES = DATA.edges.map(([a, b, f]) => ({ a, b, f: f || {} }));
const ZONE = Object.fromEntries(DATA.zones.map(z => [z.id, z]));
const GROUND = 0.6;

// ---------- water shader ----------
const WATER_UNIFORMS = { uTime: { value: 0 }, uNight: { value: 0 } };
// (helper to keep the shared time uniform) — re-defined below for clarity
function makeWater(c, r, opts) {
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false,
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
      uTime: WATER_UNIFORMS.uTime, uNight: WATER_UNIFORMS.uNight,
      uC: { value: new THREE.Vector2(c[0], c[1]) }, uR: { value: new THREE.Vector2(r[0], r[1]) }, uAmp: { value: (opts && opts.amp !== undefined) ? opts.amp : 0.3 },
      uDeep: { value: new THREE.Color((opts && opts.deep) || 0x2a93ad) }, uShallow: { value: new THREE.Color((opts && opts.shallow) || 0x8ddcd4) },
    }),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float uTime, uAmp; varying vec2 vXZ;
      void main(){ vec3 p = position; vXZ = (modelMatrix*vec4(p,1.)).xz;
        p.y += (sin(vXZ.x*.9+uTime*1.3)*.02 + cos(vXZ.y*1.1-uTime)*.02)*uAmp;
        vec4 mvPosition = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime, uNight; uniform vec2 uC, uR; uniform vec3 uDeep, uShallow; varying vec2 vXZ;
      void main(){
        float e = length((vXZ-uC)/uR); float shallow = smoothstep(.5, 1.02, e);
        vec3 col = mix(uDeep, uShallow, shallow);
        float w1 = sin(vXZ.x*1.6 + uTime*1.1 + sin(vXZ.y*1.3+uTime*.7)*1.4);
        float w2 = sin(vXZ.y*2.1 - uTime*1.3 + sin(vXZ.x*.8)*1.2);
        float c = smoothstep(.8, 1., w1*w2*.5+.5);
        col += c*.2*(1.-uNight*.5);
        col += smoothstep(.92,1.,e)*.16;
        col = mix(col, col*vec3(.22,.3,.62), uNight*.85);
        col += c*uNight*vec3(.12,.18,.32);
        gl_FragColor = vec4(col, .94);
        #include <fog_fragment>
      }`,
  });
  return m;
}

// ---------- glow points (lamps, fireflies, stars) ----------
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
}
const GLOW_TEX = glowTexture();
function glowPoints(positions, color, size, opacity = 0) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ map: GLOW_TEX, color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
  const p = new THREE.Points(geo, mat); p.renderOrder = 5; return p;
}

// ---------- canvas text texture ----------
function textTexture(text, { w = 512, h = 96, bg = '#1f5a3a', fg = '#ffd25a', font = '800 54px "Bricolage Grotesque", system-ui, sans-serif', border } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function qrTexture(seed) {
  const r = mulberry32(seed), n = 21, s = 6, c = document.createElement('canvas'); c.width = c.height = n * s + 12; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#16302a';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); if (f) { const fx = x % 14, fy = y % 14; const edge = fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); if (edge) g.fillRect(6 + x * s, 6 + y * s, s, s); } else if (r() > .5) g.fillRect(6 + x * s, 6 + y * s, s, s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

// ============================================================
// ANIMAL BUILDERS — toy-scale low-poly, setiap hewan = beberapa mesh ter-merge
// ============================================================
function legKit(color, len, r, hoof) { const k = new Kit(); k.cyl(color, 0, -len / 2, 0, r, len, 6, 0, r * 0.85); if (hoof) k.cyl(hoof, 0, -len + 0.03, 0, r * 0.9, 0.06, 6); return k.mesh(); }
function quad(o) {
  // o: {body:[len,r], bodyColor, legLen, legR, legColor, hoof, neck:[len,angle,r], head:[w,h,d], headColor, tail}
  const g = new THREE.Group(); const L = o.body[0], R = o.body[1], legLen = o.legLen;
  const body = new Kit();
  body.add(GEO.cap, o.bodyColor, 0, 0, 0, 0, 0, Math.PI / 2, R, L * 0.5, R * (o.wide || 1));
  if (o.decor) o.decor(body, L, R);
  const bm = body.mesh(); g.add(bm);
  const legs = [];
  const lx = L * 0.42, lz = R * 0.55 * (o.wide || 1);
  for (const [x, z] of [[lx, lz], [lx, -lz], [-lx, lz], [-lx, -lz]]) {
    const leg = legKit(o.legColor || o.bodyColor, legLen + R * 0.4, o.legR, o.hoof); leg.castShadow = false; leg.position.set(x, R * 0.2, z); g.add(leg); legs.push(leg);
  }
  let neck = null, head = null;
  const pivot = new THREE.Group(); pivot.position.set(L * 0.55, R * 0.35, 0); g.add(pivot);
  if (o.neck) {
    const [nl, ang, nr] = o.neck; const nk = new Kit();
    nk.cyl(o.neckColor || o.bodyColor, 0, nl / 2, 0, nr, nl, 6, 0, nr * 0.75); if (o.neckDecor) o.neckDecor(nk, nl, nr);
    neck = nk.mesh(); neck.rotation.z = -ang; pivot.add(neck);
    head = new THREE.Group(); head.position.set(Math.sin(ang) * nl, Math.cos(ang) * nl, 0); pivot.add(head);
  } else { head = new THREE.Group(); head.position.set(0.05, 0.05, 0); pivot.add(head); }
  const hk = new Kit(); o.makeHead(hk); const hm = hk.mesh(); head.add(hm);
  let tail = null;
  if (o.tail) { const tk = new Kit(); o.tail(tk); tail = tk.mesh(); tail.position.set(-L * 0.6, R * 0.3, 0); g.add(tail); }
  const root = new THREE.Group(); g.position.y = legLen + R * 0.2; root.add(g);
  root.userData = { legs, neck: pivot, head, tail, body: g, baseY: g.position.y };
  return root;
}

const ANIMAL = {
  gajah(o = {}) {
    const c = 0x8e939b, d = 0x777c84;
    return quad({ body: [0.85, 0.55], bodyColor: c, legLen: 0.45, legR: 0.17, hoof: 0xd8d2c4, wide: 0.95,
      makeHead(k) { k.ball(c, 0.25, 0.15, 0, 0.42, 0.44, 0.4, GEO.ico1); k.add(GEO.box, d, 0.12, 0.2, 0.42, 0, 0.3, 0, 0.05, 0.55, 0.45); k.add(GEO.box, d, 0.12, 0.2, -0.42, 0, -0.3, 0, 0.05, 0.55, 0.45);
        k.add(new THREE.CylinderGeometry(0.06, 0.13, 1, 6), c, 0.62, -0.25, 0, 0, 0, 0.35, 1, 0.75, 1); k.add(new THREE.CylinderGeometry(0.045, 0.07, 1, 6), c, 0.78, -0.72, 0, 0, 0, 0.05, 1, 0.35, 1);
        k.cone(0xf4efe2, 0.5, -0.08, 0.16, 0.05, 0.3, 5); k.cone(0xf4efe2, 0.5, -0.08, -0.16, 0.05, 0.3, 5);
        k.ball(0x1d1d1d, 0.55, 0.3, 0.2, 0.04); k.ball(0x1d1d1d, 0.55, 0.3, -0.2, 0.04); },
      tail(k) { k.add(GEO.cyl5, 0x6b6f76, -0.1, -0.3, 0, 0, 0, -0.4, 0.03, 0.6, 0.03); },
    });
  },
  jerapah() {
    const c = 0xe8b14b, s = 0x9b5a2a;
    return quad({ body: [0.55, 0.27], bodyColor: c, legLen: 0.95, legR: 0.055, legColor: 0xe9bf63, hoof: 0x3b2a1e,
      decor(k, L, R) { for (let i = 0; i < 9; i++) k.box(s, rr(-L * .5, L * .5), rr(-R * .2, R * .9), (i % 2 ? 1 : -1) * R * 0.93, 0.16, 0.12, 0.02, rr(0, 1)); for (let i = 0; i < 4; i++) k.box(s, rr(-L * .4, L * .4), R * 0.98, rr(-R * .4, R * .4), 0.15, 0.02, 0.13); },
      neck: [1.25, 0.32, 0.11], neckColor: c, neckDecor(k, nl) { for (let i = 0; i < 5; i++) k.box(s, (i % 2 ? .1 : -.1), nl * (0.15 + i * 0.16), (i % 2 ? 1 : -1) * 0.07, 0.08, 0.1, 0.02); k.box(0x7a4a22, -0.1, nl * 0.55, 0, 0.04, nl * 0.9, 0.05); },
      makeHead(k) { k.box(c, 0.12, 0, 0, 0.36, 0.17, 0.16); k.box(0xd79c3f, 0.3, -0.03, 0, 0.12, 0.12, 0.13); k.cyl(0x6b4421, -0.02, 0.15, 0.05, 0.025, 0.14, 5); k.cyl(0x6b4421, -0.02, 0.15, -0.05, 0.025, 0.14, 5);
        k.ball(0x3b2a1e, -0.02, 0.23, 0.05, 0.04); k.ball(0x3b2a1e, -0.02, 0.23, -0.05, 0.04); k.box(c, -0.04, 0.06, 0.12, 0.08, 0.04, 0.1); k.box(c, -0.04, 0.06, -0.12, 0.08, 0.04, 0.1); k.ball(0x111, 0.12, 0.05, 0.085, 0.025); k.ball(0x111, 0.12, 0.05, -0.085, 0.025); },
      tail(k) { k.add(GEO.cyl5, c, -0.05, -0.25, 0, 0, 0, -0.25, 0.025, 0.5, 0.025); k.ball(0x3b2a1e, -0.12, -0.52, 0, 0.05); },
    });
  },
  zebra() {
    const c = 0xf3f1ea, s = 0x222222;
    return quad({ body: [0.55, 0.24], bodyColor: c, legLen: 0.42, legR: 0.055, hoof: 0x222,
      decor(k, L, R) { for (let i = 0; i < 7; i++) { const x = -L * .55 + i * L * .18; k.add(GEO.box, s, x, 0, 0, 0, 0, 0.25, 0.05, R * 2.05, R * 2.02); } },
      neck: [0.4, 0.75, 0.1], neckDecor(k, nl) { k.box(s, -0.08, nl / 2, 0, 0.06, nl * 1.05, 0.05); k.box(s, 0, nl * .4, 0, 0.21, 0.04, 0.205); },
      makeHead(k) { k.add(GEO.box, c, 0.14, -0.04, 0, 0, 0, -0.5, 0.36, 0.14, 0.14); k.add(GEO.box, s, 0.27, -0.13, 0, 0, 0, -0.5, 0.1, 0.11, 0.12); k.cone(c, -0.02, 0.12, 0.05, 0.03, 0.1, 4); k.cone(c, -0.02, 0.12, -0.05, 0.03, 0.1, 4); k.ball(0x111, 0.12, 0.03, 0.07, 0.02); k.ball(0x111, 0.12, 0.03, -0.07, 0.02); },
      tail(k) { k.add(GEO.cyl5, s, -0.05, -0.2, 0, 0, 0, -0.3, 0.02, 0.4, 0.02); },
    });
  },
  unta() {
    const c = 0xcda36a;
    return quad({ body: [0.6, 0.3], bodyColor: c, legLen: 0.75, legR: 0.06, hoof: 0x6b5235,
      decor(k) { k.ball(0xc0955c, 0.02, 0.3, 0, 0.28, 0.3, 0.24, GEO.ico1); },
      neck: [0.55, 0.55, 0.09], makeHead(k) { k.add(GEO.box, c, 0.12, 0.02, 0, 0, 0, -0.2, 0.32, 0.14, 0.13); k.ball(0x111, 0.08, 0.08, 0.07, 0.025); k.ball(0x111, 0.08, 0.08, -0.07, 0.025); k.cone(c, -0.03, 0.12, 0.05, 0.03, 0.08, 4); k.cone(c, -0.03, 0.12, -0.05, 0.03, 0.08, 4); },
      tail(k) { k.add(GEO.cyl5, c, -0.04, -0.22, 0, 0, 0, -0.25, 0.025, 0.45, 0.025); },
    });
  },
  harimau(o = {}) {
    const c = o.white ? 0xf1ede3 : 0xe57a26, s = 0x1e1b1a, belly = 0xf6eadb;
    const a = quad({ body: [0.7, 0.21], bodyColor: c, legLen: 0.26, legR: 0.065,
      decor(k, L, R) { for (let i = 0; i < 6; i++) k.add(GEO.box, s, -L * .45 + i * L * .17, R * .5, 0, 0.4 * (i % 2 ? 1 : -1), 0, 0.15, 0.045, R * 1.2, R * 2.06); k.add(GEO.box, belly, 0, -R * .75, 0, 0, 0, 0, L * .9, 0.04, R * 1.3); },
      makeHead(k) { k.ball(c, 0.1, 0.06, 0, 0.21, 0.19, 0.2, GEO.ico1); k.box(belly, 0.27, 0.0, 0, 0.12, 0.1, 0.16); k.box(s, 0.31, 0.02, 0, 0.03, 0.04, 0.05); k.cone(c, 0.02, 0.24, 0.11, 0.05, 0.09, 4); k.cone(c, 0.02, 0.24, -0.11, 0.05, 0.09, 4);
        k.ball(o.white ? 0x3d8fd1 : 0xe0c13c, 0.25, 0.12, 0.08, 0.03); k.ball(o.white ? 0x3d8fd1 : 0xe0c13c, 0.25, 0.12, -0.08, 0.03); k.box(s, 0.12, 0.2, 0, 0.12, 0.02, 0.03); },
      tail(k) { k.add(GEO.cyl5, c, -0.25, 0.08, 0, 0, 0, 1.1, 0.035, 0.55, 0.035); k.add(GEO.cyl5, s, -0.48, 0.2, 0, 0, 0, 1.1, 0.04, 0.12, 0.04); },
    });
    return a;
  },
  singa() {
    const c = 0xd6a75e, m = 0x8a4b1f;
    return quad({ body: [0.66, 0.22], bodyColor: c, legLen: 0.28, legR: 0.07,
      makeHead(k) { k.ball(m, 0.04, 0.08, 0, 0.34, 0.34, 0.34, GEO.ico); k.ball(c, 0.14, 0.06, 0, 0.2, 0.19, 0.19, GEO.ico1); k.box(0xead2a6, 0.3, 0.0, 0, 0.12, 0.1, 0.15); k.box(0x2a1a12, 0.35, 0.03, 0, 0.03, 0.04, 0.05); k.ball(0x2a1a12, 0.27, 0.12, 0.08, 0.025); k.ball(0x2a1a12, 0.27, 0.12, -0.08, 0.025); },
      tail(k) { k.add(GEO.cyl5, c, -0.25, 0.05, 0, 0, 0, 1.2, 0.03, 0.55, 0.03); k.ball(m, -0.5, 0.15, 0, 0.07); },
    });
  },
  rusa(o = {}) {
    const c = o.color || 0xa86c3d, horn = o.horn || 0xe2d3b0;
    return quad({ body: [0.5, 0.2], bodyColor: c, legLen: 0.45, legR: 0.045, hoof: 0x2b1d14,
      decor(k, L, R) { k.box(0xf2e6cf, -L * .55, R * .2, 0, 0.06, 0.16, 0.16); },
      neck: [0.35, 0.45, 0.075], makeHead(k) { k.add(GEO.box, c, 0.1, 0, 0, 0, 0, -0.3, 0.26, 0.12, 0.12); k.box(0x2b1d14, 0.24, -0.06, 0, 0.05, 0.05, 0.06); k.cone(c, -0.02, 0.1, 0.07, 0.035, 0.12, 4); k.cone(c, -0.02, 0.1, -0.07, 0.035, 0.12, 4);
        if (o.antler !== false) { for (const s of [1, -1]) { k.add(GEO.cyl5, horn, 0.0, 0.2, 0.06 * s, 0.4 * s, 0, -0.2, 0.018, 0.3, 0.018); k.add(GEO.cyl5, horn, 0.07, 0.3, 0.12 * s, 0.9 * s, 0, 0.5, 0.015, 0.16, 0.015); k.add(GEO.cyl5, horn, -0.05, 0.33, 0.13 * s, 0.6 * s, 0, -0.6, 0.015, 0.15, 0.015); } } },
      tail(k) { k.box(0xf2e6cf, 0, 0, 0, 0.08, 0.08, 0.05); },
    });
  },
  banteng(o = {}) {
    const c = o.color || 0x5a3a26;
    return quad({ body: [0.62, 0.27], bodyColor: c, legLen: 0.36, legR: 0.07, legColor: 0xf0e8d8, hoof: 0x222,
      decor(k, L, R) { k.ball(c, L * .25, R * .5, 0, 0.26, 0.24, 0.24); k.box(0xf0e8d8, -L * .62, 0, 0, 0.05, 0.2, 0.22); },
      makeHead(k) { k.add(GEO.box, c, 0.18, -0.08, 0, 0, 0, -0.5, 0.3, 0.18, 0.18); k.box(0xd9cdb6, 0.31, -0.18, 0, 0.08, 0.1, 0.14); for (const s of [1, -1]) { k.add(GEO.cyl5, 0xe6dcc5, 0.06, 0.08, 0.13 * s, 0.9 * s, 0, 0.2, 0.025, 0.2, 0.025); k.add(GEO.cone5, 0xe6dcc5, 0.08, 0.17, 0.2 * s, -0.4 * s, 0, 0.1, 0.022, 0.12, 0.022); } },
      tail(k) { k.add(GEO.cyl5, c, -0.04, -0.2, 0, 0, 0, -0.2, 0.02, 0.4, 0.02); },
    });
  },
  kudanil() {
    const c = 0x8f7b88, p = 0xd79aa0;
    return quad({ body: [0.7, 0.42], bodyColor: c, legLen: 0.12, legR: 0.12, wide: 1.05,
      makeHead(k) { k.add(GEO.box, c, 0.22, -0.06, 0, 0, 0, 0, 0.42, 0.3, 0.38); k.box(p, 0.44, -0.12, 0, 0.12, 0.2, 0.4); k.ball(c, 0.12, 0.13, 0.12, 0.07); k.ball(c, 0.12, 0.13, -0.12, 0.07); k.ball(0x111, 0.3, 0.11, 0.12, 0.03); k.ball(0x111, 0.3, 0.11, -0.12, 0.03); k.cone(c, 0.02, 0.2, 0.13, 0.04, 0.07, 4); k.cone(c, 0.02, 0.2, -0.13, 0.04, 0.07, 4); },
      tail(k) { k.box(c, -0.04, 0, 0, 0.1, 0.04, 0.03); },
    });
  },
  babi() {
    const c = 0x7c7672;
    return quad({ body: [0.42, 0.18], bodyColor: c, legLen: 0.2, legR: 0.04,
      makeHead(k) { k.add(GEO.box, c, 0.1, -0.03, 0, 0, 0, -0.2, 0.24, 0.15, 0.15); k.cyl(0xc9a4a0, 0.24, -0.05, 0, 0.05, 0.05, 6); for (const s of [1, -1]) k.add(GEO.cone4, 0xf1ead8, 0.12, 0.12, 0.05 * s, 0, 0, -0.6, 0.018, 0.2, 0.018); },
      tail(k) { k.box(c, 0, 0, 0, 0.08, 0.02, 0.02); },
    });
  },
  beruang() {
    const c = 0x2b2522;
    return quad({ body: [0.5, 0.25], bodyColor: c, legLen: 0.2, legR: 0.08,
      makeHead(k) { k.ball(c, 0.08, 0.08, 0, 0.2, 0.18, 0.2, GEO.ico1); k.box(0xc6a46a, 0.22, 0.03, 0, 0.12, 0.09, 0.12); k.ball(c, 0.0, 0.25, 0.12, 0.06); k.ball(c, 0.0, 0.25, -0.12, 0.06); k.add(GEO.box, 0xe5b54a, -0.12, -0.12, 0, 0, 0, 0.3, 0.05, 0.12, 0.22); },
    });
  },
  domba() {
    const k0 = 0xf4f1ea, d = 0x2b2826;
    return quad({ body: [0.32, 0.2], bodyColor: k0, legLen: 0.18, legR: 0.035, legColor: d,
      decor(k) { for (let i = 0; i < 7; i++) k.ball(k0, rr(-.2, .2), rr(0, .18), rr(-.17, .17), 0.12, 0.12, 0.12, GEO.ico, 0.05); },
      makeHead(k) { k.box(d, 0.08, 0.02, 0, 0.16, 0.12, 0.12); k.box(d, 0.0, 0.06, 0.09, 0.04, 0.03, 0.08); k.box(d, 0.0, 0.06, -0.09, 0.04, 0.03, 0.08); },
    });
  },
  kelinci() {
    const g = new THREE.Group(); const k = new Kit(); const c = pick([0xf6f4ef, 0xd9c7ae, 0x8c7a6a]);
    k.ball(c, 0, 0.12, 0, 0.14, 0.12, 0.12, GEO.ico1); k.ball(c, 0.12, 0.2, 0, 0.08); k.box(c, 0.1, 0.32, 0.03, 0.03, 0.14, 0.04); k.box(c, 0.1, 0.32, -0.03, 0.03, 0.14, 0.04); k.ball(0xfff, -0.14, 0.14, 0, 0.04); k.ball(0x111, 0.17, 0.22, 0.04, 0.015); k.ball(0x111, 0.17, 0.22, -0.04, 0.015);
    const m = k.mesh(); g.add(m); g.userData = { hop: true, body: m, baseY: 0 }; return g;
  },
  komodo() {
    const g = new THREE.Group(), c = 0x7f7b58, d = 0x625e44, belly = 0x9c9672;
    const body = new Kit();
    body.add(GEO.cap, c, 0, 0.13, 0, 0, 0, Math.PI / 2, 0.15, 0.42, 0.18);
    body.box(d, 0, 0.27, 0, 0.6, 0.03, 0.08); for (let i = 0; i < 8; i++) body.box(belly, rr(-.3, .3), rr(0.12, 0.25), (i % 2 ? 1 : -1) * 0.165, 0.05, 0.04, 0.01);
    for (const [x, z] of [[0.22, 1], [0.22, -1], [-0.2, 1], [-0.2, -1]]) { body.add(GEO.cyl5, c, x, 0.06, z * 0.21, z * 1.0, 0, 0, 0.04, 0.2, 0.04); body.box(d, x + 0.03, 0.0, z * 0.29, 0.09, 0.03, 0.06); }
    const bm = body.mesh(); g.add(bm);
    const head = new THREE.Group(); head.position.set(0.4, 0.15, 0); g.add(head);
    const hk = new Kit(); hk.add(GEO.box, c, 0.12, 0, 0, 0, 0, -0.08, 0.28, 0.11, 0.14); hk.box(d, 0.26, -0.02, 0, 0.1, 0.06, 0.11); hk.ball(0x231f17, 0.12, 0.05, 0.07, 0.02); hk.ball(0x231f17, 0.12, 0.05, -0.07, 0.02);
    head.add(hk.mesh());
    const tk = new Kit(); tk.add(new THREE.ConeGeometry(0.1, 1, 6), c, -0.38, 0, 0, 0, 0, Math.PI / 2, 1, 0.75, 1); const tail = tk.mesh(); tail.position.set(-0.32, 0.12, 0); g.add(tail);
    const tg = new Kit(); tg.box(0xd23b3b, 0.33, -0.03, 0, 0.16, 0.012, 0.02); tg.add(GEO.box, 0xd23b3b, 0.42, -0.03, 0.015, 0, 0.5, 0, 0.05, 0.01, 0.01); tg.add(GEO.box, 0xd23b3b, 0.42, -0.03, -0.015, 0, -0.5, 0, 0.05, 0.01, 0.01);
    const tongue = tg.mesh(false); tongue.visible = false; head.add(tongue);
    const root = new THREE.Group(); root.add(g); root.userData = { body: g, head, tail, tongue, crawl: true, baseY: 0 }; return root;
  },
  buaya() {
    const r = ANIMAL.komodo(); r.traverse(o => { if (o.isMesh) { const col = o.geometry.attributes.color; for (let i = 0; i < col.count; i++) { col.setXYZ(i, col.getX(i) * 0.7, col.getY(i) * 0.95, col.getZ(i) * 0.55); } } });
    r.scale.set(1.5, 1, 1.25); return r;
  },
  monyet(o = {}) {
    const g = new THREE.Group(); const c = o.color || 0x7a5a3c, f = o.face || 0xd8b48c; const k = new Kit();
    k.ball(c, 0, 0.18, 0, 0.13, 0.16, 0.12, GEO.ico1); k.ball(c, 0.02, 0.38, 0, 0.1, 0.1, 0.1, GEO.ico1); k.box(f, 0.09, 0.37, 0, 0.04, 0.08, 0.1);
    if (o.nose) k.add(GEO.cone5, o.nose, 0.13, 0.36, 0, 0, 0, -Math.PI / 2, 0.03, 0.09, 0.03);
    k.add(GEO.cyl5, c, 0.05, 0.18, 0.12, 0.6, 0, -0.3, 0.03, 0.26, 0.03); k.add(GEO.cyl5, c, 0.05, 0.18, -0.12, -0.6, 0, -0.3, 0.03, 0.26, 0.03);
    k.add(GEO.cyl5, c, 0.06, 0.05, 0.07, 0, 0, -1.2, 0.035, 0.16, 0.035); k.add(GEO.cyl5, c, 0.06, 0.05, -0.07, 0, 0, -1.2, 0.035, 0.16, 0.035);
    k.add(GEO.cyl5, o.tailColor || c, -0.16, 0.08, 0, 0, 0, 0.9, 0.022, 0.35, 0.022);
    const m = k.mesh(); g.add(m); g.userData = { hop: o.hop !== false, body: m, baseY: 0, sit: true }; return g;
  },
  orangutan() {
    const g = new THREE.Group(); const c = 0xb4521f, f = 0x6b3b22; const k = new Kit();
    k.ball(c, 0, 0.3, 0, 0.26, 0.3, 0.24, GEO.ico); k.ball(c, 0.04, 0.62, 0, 0.16, 0.15, 0.16, GEO.ico1); k.box(f, 0.17, 0.6, 0, 0.06, 0.14, 0.18);
    for (const s of [1, -1]) { k.add(GEO.cyl5, c, 0.12, 0.3, 0.27 * s, 0.25 * s, 0, -0.5, 0.06, 0.55, 0.06); k.add(GEO.cyl5, c, 0.0, 0.06, 0.12 * s, 0, 0, 0, 0.06, 0.2, 0.06); }
    for (let i = 0; i < 6; i++) k.ball(0xa04619, rr(-.15, .1), rr(0.15, 0.45), rr(-.2, .2), 0.1, 0.12, 0.1, GEO.ico, 0.04);
    const m = k.mesh(); g.add(m); g.userData = { hop: false, body: m, baseY: 0, sway: true }; return g;
  },
  burung(o = {}) {
    const g = new THREE.Group(); const c = o.color || 0xf4f2ee, k = new Kit();
    k.ball(c, 0, 0.14, 0, 0.12, 0.1, 0.09, GEO.ico1); k.ball(c, 0.1, 0.24, 0, 0.07); k.add(GEO.cone4, o.beak || 0xe2b33c, 0.19, 0.23, 0, 0, 0, -Math.PI / 2, 0.025, 0.08, 0.025);
    if (o.mask) { k.ball(o.mask, 0.13, 0.26, 0.05, 0.025); k.ball(o.mask, 0.13, 0.26, -0.05, 0.025); }
    if (o.crest) k.add(GEO.cone4, o.crest, 0.06, 0.34, 0, 0, 0, 0.5, 0.03, 0.12, 0.03);
    if (o.casque) k.box(o.casque, 0.17, 0.3, 0, 0.12, 0.05, 0.04);
    k.add(GEO.box, o.tail || c, -0.14, 0.13, 0, 0, 0, 0.3, 0.14, 0.03, 0.08); k.cyl(0x8a6a3a, 0.02, 0.03, 0, 0.012, 0.08, 5);
    const m = k.mesh(); g.add(m); g.userData = { hop: true, body: m, baseY: 0 }; return g;
  },
  flamingo(o = {}) {
    const g = new THREE.Group(); const c = o.color || 0xf28aa0, k = new Kit();
    k.ball(c, 0, 0.62, 0, 0.17, 0.12, 0.11, GEO.ico1); k.add(GEO.cyl5, c, 0.1, 0.8, 0, 0, 0, -0.25, 0.025, 0.3, 0.025); k.add(GEO.cyl5, c, 0.17, 0.98, 0, 0, 0, 0.6, 0.022, 0.15, 0.022); k.ball(c, 0.2, 1.04, 0, 0.05);
    k.add(GEO.cone4, o.beak || 0x2b2b2b, 0.26, 1.0, 0, 0, 0, -2.2, 0.02, 0.08, 0.02);
    k.add(GEO.cyl5, o.leg || 0xe06f86, 0.0, 0.28, 0.03, 0, 0, 0, 0.012, 0.56, 0.012); k.add(GEO.cyl5, o.leg || 0xe06f86, 0.0, 0.33, -0.03, 0, 0, 0.5, 0.012, 0.4, 0.012);
    const m = k.mesh(); g.add(m); g.userData = { hop: false, body: m, baseY: 0, bob: true }; return g;
  },
  burungunta() {
    const g = new THREE.Group(), k = new Kit();
    k.ball(0x2a2524, 0, 0.75, 0, 0.26, 0.2, 0.2, GEO.ico1); k.ball(0xf3efe6, -0.25, 0.8, 0, 0.1, 0.1, 0.12); k.add(GEO.cyl5, 0xd8a7a0, 0.18, 1.08, 0, 0, 0, -0.2, 0.035, 0.5, 0.035); k.ball(0xd8a7a0, 0.24, 1.34, 0, 0.06); k.add(GEO.cone4, 0xe6c48a, 0.3, 1.33, 0, 0, 0, -Math.PI / 2, 0.02, 0.07, 0.02);
    k.add(GEO.cyl5, 0xd8a7a0, 0.02, 0.32, 0.07, 0, 0, 0.05, 0.03, 0.62, 0.03); k.add(GEO.cyl5, 0xd8a7a0, 0.02, 0.32, -0.07, 0, 0, -0.1, 0.03, 0.62, 0.03);
    const m = k.mesh(); g.add(m); g.userData = { hop: false, body: m, baseY: 0, bob: true }; return g;
  },
};
// ---------- satwa air, reptil & lainnya (Aquanoctudio, Reptil, Kids Zoo, Karantina) ----------
// Semua menghadap +x seperti hewan lain. Tidak memakai RAND supaya aman dipakai di peta tanpa menggeser tata letak acak.
const _tq = new THREE.Quaternion(), _te = new THREE.Euler(), _up = new THREE.Vector3(0, 1, 0), _tn = new THREE.Vector3();
function fin3(k, col, bx, by, len, ang, w, t = 0.014) { k.add(GEO.cone4, col, bx - Math.sin(ang) * len / 2, by + Math.cos(ang) * len / 2, 0, 0, 0, ang, w, len, t); } // sirip segitiga: pangkal di (bx,by), ujung ke arah sudut ang
function onDome(k, geo, color, x, z, a, b, c, y0, r, h = 0.02) { // tempel keping (sisik/tempurung) di permukaan kubah elipsoid
  const yy = b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2 - (z / c) ** 2)); _tn.set(x / (a * a), yy / (b * b), z / (c * c)).normalize(); _tq.setFromUnitVectors(_up, _tn); _te.setFromQuaternion(_tq);
  const ex = _te.x, ey = _te.y, ez = _te.z; k.add(geo, color, x, y0 + yy - h * 0.3, z, ex, ey, ez, r, h, r * 0.86);
}
Object.assign(ANIMAL, {
  ikan(o = {}) {
    const L = o.len || 1, H = o.h || 0.22, Wd = o.w || 0.15, c = o.color || 0x4fb3d9, belly = o.belly || c, fin = o.fin || c, tailC = o.tailColor || fin;
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const k = new Kit();
    // tinggi (bR) & lebar (bW) setengah badan di posisi x (satuan L), supaya sirip & corak menempel di permukaan
    const bR = xn => xn > -0.11 ? H * Math.sqrt(Math.max(0, 1 - ((xn - 0.06) / 0.36) ** 2)) : H * 0.78 * Math.max(0, (xn + 0.61) / 0.5);
    const bW = xn => xn > -0.11 ? Wd * Math.sqrt(Math.max(0, 1 - ((xn - 0.06) / 0.36) ** 2)) : Wd * 0.72 * Math.max(0, (xn + 0.61) / 0.5);
    k.ball(c, 0.06 * L, 0, 0, 0.36 * L, H, Wd, GEO.ico1);
    k.add(GEO.cone8, c, -0.36 * L, 0, 0, 0, 0, Math.PI / 2, H * 0.78, 0.5 * L, Wd * 0.72);
    k.ball(belly, 0.06 * L, -H * 0.42, 0, 0.31 * L, H * 0.6, Wd * 1.02, GEO.ico1);
    if (o.snout) k.add(GEO.cone8, c, 0.47 * L, -H * 0.05, 0, 0, 0, -Math.PI / 2, H * 0.62, 0.2 * L, Wd * 0.62);
    for (const sz of [1, -1]) { k.ball(0xffffff, 0.3 * L, H * 0.2, sz * Wd * 0.7, 0.028 * L + 0.012); k.ball(0x111111, 0.31 * L + 0.006, H * 0.2, sz * (Wd * 0.7 + 0.012), 0.016 * L + 0.007); }
    for (const sz of [1, -1]) k.add(GEO.box, fin, 0.14 * L, -H * 0.55, sz * (Wd + 0.04 * L), sz * -0.45, sz * 0.35, 0, (o.pec || 0.18) * L, 0.012, 0.12 * L);
    const dx = (o.dorsalX ?? 0) * L, dw = (o.dorsal || 0.12) * L, dh = (o.dorsalH || 0.7) * H, sw = o.sweep ?? 0.3;
    const dy = bR(o.dorsalX ?? 0) * 0.9; fin3(k, fin, dx, dy, dh, sw, dw);
    if (o.tipColor) fin3(k, o.tipColor, dx - Math.sin(sw) * dh * 0.72, dy + Math.cos(sw) * dh * 0.72, dh * 0.3, sw, dw * 0.3, 0.02);
    if (o.anal) fin3(k, fin, -0.42 * L, -bR(-0.42) * 0.9, H * 0.5, Math.PI - 0.3, 0.09 * L);
    if (o.patches) for (const [x, w] of o.patches) k.ball(o.patchColor, x * L, H * 0.5, 0, w * L, H * 0.55, Wd * 0.82, GEO.ico1);
    if (o.red) for (let i = 0; i < 6; i++) { const xn = -0.06 - i * 0.075; for (const sz of [1, -1]) k.ball(0xa83a28, xn * L, -bR(xn) * 0.2, sz * bW(xn) * 0.93, 0.034 * L, bR(xn) * 0.5, 0.012); }
    body.add(k.mesh());
    const tail = new THREE.Group(); tail.position.set(-0.6 * L, 0, 0); body.add(tail); const tk = new Kit();
    if (o.round) { tk.ball(tailC, -0.05 * L, 0, 0, 0.07 * L, H * 0.6, 0.016, GEO.ico1); tk.ball(c, 0.005 * L, 0, 0, 0.03 * L, H * 0.22, 0.03, GEO.ico1); }
    else if (o.shark) { const a = 1.0, ul = H * 2.1; fin3(tk, tailC, 0.03 * L, 0, ul, a, 0.075 * L); fin3(tk, tailC, 0.03 * L, 0, H * 1.2, 2.35, 0.06 * L); if (o.tipColor) { const r = ul * 0.76; fin3(tk, o.tipColor, 0.03 * L - Math.sin(a) * r, Math.cos(a) * r, ul * 0.26, a, 0.024 * L, 0.02); } }
    else { const tw = o.tailW || 0.07, tl = o.tailL || 0.24; fin3(tk, tailC, 0.02 * L, 0, tl * L, 0.95, tw * L); fin3(tk, tailC, 0.02 * L, 0, tl * L, 2.2, tw * L); }
    tail.add(tk.mesh());
    root.userData = { body, tail, swim: true, lift: o.lift ?? 0.4, baseY: 0 }; return root;
  },
  penyu(o = {}) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const sh = o.shell || 0x6f6a37, sc = o.scute || 0x52542a, skin = o.skin || 0x9aa36a, pl = 0xd9cf9a; const k = new Kit();
    k.add(GEO.hemi, sh, 0, 0.06, 0, 0, 0, 0, 0.46, 0.17, 0.36); k.add(GEO.cyl12, pl, 0, 0.055, 0, 0, 0, 0, 0.43, 0.03, 0.33);
    for (const [x, z, r] of [[0.22, 0, 0.075], [0.07, 0, 0.085], [-0.08, 0, 0.085], [-0.23, 0, 0.07], [0.13, 0.15, 0.07], [-0.03, 0.18, 0.07], [-0.18, 0.15, 0.06], [0.13, -0.15, 0.07], [-0.03, -0.18, 0.07], [-0.18, -0.15, 0.06]]) onDome(k, GEO.cyl6, sc, x, z, 0.46, 0.17, 0.36, 0.06, r);
    k.ball(skin, 0.4, 0.085, 0, 0.1, 0.06, 0.08); k.ball(skin, 0.53, 0.1, 0, 0.12, 0.085, 0.09, GEO.ico1);
    for (const sz of [1, -1]) k.ball(0x161616, 0.6, 0.125, sz * 0.06, 0.018); k.add(GEO.cone5, skin, -0.49, 0.065, 0, 0, 0, Math.PI / 2, 0.04, 0.12, 0.03);
    body.add(k.mesh());
    const flip = [];
    for (const sz of [1, -1]) {
      const f = new THREE.Group(); f.position.set(0.2, 0.075, sz * 0.3); const fk = new Kit(); fk.add(GEO.box, skin, -0.06, 0, sz * 0.17, 0, sz * 0.55, 0, 0.13, 0.025, 0.36); f.add(fk.mesh()); body.add(f); flip.push(f);
      const r = new Kit(); r.add(GEO.box, skin, -0.33, 0.06, sz * 0.27, 0, sz * -0.6, 0, 0.11, 0.02, 0.16); body.add(r.mesh());
    }
    root.userData = { body, flip, swim: true, lift: o.lift ?? 0.3, baseY: 0 }; return root;
  },
  kurakura() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const sh = 0x6b6256, sc = 0x575047, skin = 0x857d70; const k = new Kit();
    for (const [x, z] of [[0.24, 0.19], [0.24, -0.19], [-0.24, 0.18], [-0.24, -0.18]]) { k.cyl(skin, x, 0.1, z, 0.075, 0.2, 6); k.cyl(0x6b655a, x, 0.015, z, 0.085, 0.03, 6); }
    k.add(GEO.hemi, sh, 0, 0.16, 0, 0, 0, 0, 0.42, 0.36, 0.34); k.add(GEO.cyl12, 0x8a826f, 0, 0.16, 0, 0, 0, 0, 0.43, 0.04, 0.35);
    for (const [x, z, r] of [[0.0, 0, 0.11], [0.2, 0, 0.09], [-0.2, 0, 0.09], [0.1, 0.17, 0.09], [-0.1, 0.17, 0.09], [0.1, -0.17, 0.09], [-0.1, -0.17, 0.09], [0.28, 0.15, 0.06], [0.28, -0.15, 0.06], [-0.28, 0.15, 0.06], [-0.28, -0.15, 0.06]]) onDome(k, GEO.cyl6, sc, x, z, 0.42, 0.36, 0.34, 0.16, r, 0.025);
    k.add(GEO.cone5, skin, -0.44, 0.14, 0, 0, 0, Math.PI / 2, 0.035, 0.1, 0.03); body.add(k.mesh());
    const neck = new THREE.Group(); neck.position.set(0.36, 0.2, 0); body.add(neck); const nk = new Kit();
    nk.add(GEO.cyl6, skin, 0.08, 0.04, 0, 0, 0, -0.9, 0.06, 0.2, 0.06); nk.ball(skin, 0.2, 0.1, 0, 0.1, 0.075, 0.08, GEO.ico1); for (const sz of [1, -1]) nk.ball(0x161616, 0.25, 0.13, sz * 0.055, 0.016);
    neck.add(nk.mesh()); root.userData = { body, neck, baseY: 0 }; return root;
  },
  trenggiling() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const sc = 0x8b6a44, sd = 0x6d5134, skin = 0xc9a27e; const k = new Kit();
    for (const [x, z] of [[0.18, 0.1], [0.18, -0.1], [-0.18, 0.1], [-0.18, -0.1]]) { k.cyl(sd, x, 0.06, z, 0.04, 0.12, 6); k.box(0x3a2a1a, x + 0.04, 0.01, z, 0.06, 0.02, 0.05); }
    k.ball(sd, 0, 0.2, 0, 0.34, 0.15, 0.15, GEO.ico1);
    for (let i = 0; i < 6; i++) { const x = 0.24 - i * 0.1, r = 0.165 - Math.abs(i - 2) * 0.012; k.add(GEO.hemi, i % 2 ? sc : sd, x, 0.2, 0, 0, 0, -0.3, 0.09, r, r * 1.05); }
    for (let j = 0; j < 6; j++) { const r = 0.12 - j * 0.016; k.add(GEO.hemi, j % 2 ? sd : sc, -0.36 - j * 0.085, 0.17 - j * 0.028, 0, 0, 0, -0.3 - j * 0.05, 0.07, r, r * 1.05); }
    k.add(GEO.cone6, skin, 0.42, 0.16, 0, 0, 0, -Math.PI / 2, 0.075, 0.22, 0.07); for (const sz of [1, -1]) k.ball(0x161616, 0.4, 0.2, sz * 0.05, 0.014);
    body.add(k.mesh()); root.userData = { body, crawl: true, baseY: 0 }; return root;
  },
  ular(o = {}) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const c = o.color || 0xb89a5a, d = o.dark || 0x4f3b22; const k = new Kit(); const N = 48; let last = null;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), a = u * TAU * 2.1 + 0.6, r = 0.34 - u * 0.19, y = 0.05 + u * 0.12, sr = 0.05 + u * 0.016; last = [Math.cos(a) * r, y, Math.sin(a) * r]; k.ball(o.pattern && i % 3 === 0 ? d : c, last[0], last[1], last[2], sr * 1.25, sr, sr * 1.25); }
    for (let i = 1; i <= 9; i++) { const u = i / 9; const x = last[0] + (0.06 - last[0]) * u, y = last[1] + (0.36 - last[1]) * Math.sin(u * Math.PI / 2), z = last[2] * (1 - u); k.ball(o.pattern && i % 3 === 0 ? d : c, x, y, z, 0.06, 0.06, 0.06); }
    body.add(k.mesh());
    const neck = new THREE.Group(); neck.position.set(0.06, 0.37, 0); body.add(neck); const hk = new Kit();
    if (o.hood) hk.ball(c, -0.01, 0.0, 0, 0.03, 0.13, 0.11, GEO.ico1);
    hk.ball(c, 0.07, 0.04, 0, 0.085, 0.04, 0.055, GEO.ico1); for (const sz of [1, -1]) hk.ball(0xf2d14a, 0.1, 0.06, sz * 0.04, 0.012);
    hk.box(0xd23b3b, 0.17, 0.035, 0, 0.06, 0.006, 0.012); neck.add(hk.mesh());
    root.userData = { body, neck, baseY: 0 }; return root;
  },
  soasoa() {
    const r = ANIMAL.komodo(); r.traverse(o => { if (o.isMesh) { const col = o.geometry.attributes.color; for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * 0.78, col.getY(i) * 1.08, col.getZ(i) * 0.62); } });
    const sk = new Kit(); sk.add(GEO.cone4, 0x55602c, -0.26, 0.12, 0, 0, 0, 0.15, 0.2, 0.15, 0.008); sk.add(GEO.cone4, 0x55602c, -0.02, 0.09, 0, 0, 0, 0, 0.08, 0.09, 0.008);
    r.userData.tail.add(sk.mesh()); return r;
  },
});

const MODEL = {
  komodo: () => ANIMAL.komodo(), harimau: () => ANIMAL.harimau(), harimauputih: () => ANIMAL.harimau({ white: true }), singa: () => ANIMAL.singa(),
  gajah: () => ANIMAL.gajah(), jerapah: () => ANIMAL.jerapah(), zebra: () => ANIMAL.zebra(), unta: () => ANIMAL.unta(), rusa: () => ANIMAL.rusa(),
  banteng: () => ANIMAL.banteng(), kudanil: () => ANIMAL.kudanil(), babi: () => ANIMAL.babi(), beruang: () => ANIMAL.beruang(), domba: () => ANIMAL.domba(),
  kelinci: () => ANIMAL.kelinci(), buaya: () => ANIMAL.buaya(), monyet: () => ANIMAL.monyet(), orangutan: () => ANIMAL.orangutan(),
  bekantan: () => ANIMAL.monyet({ color: 0xc9773d, face: 0xe7b08a, nose: 0xe39a7a, tailColor: 0xeee4cf }),
  burung: () => ANIMAL.burung(), jalakbali: () => ANIMAL.burung({ color: 0xf8f7f2, mask: 0x2f6fd0, crest: 0xf8f7f2, tail: 0x222 }),
  kakatua: () => ANIMAL.burung({ color: 0xf8f7f2, crest: 0xf2cf2b, beak: 0x333 }), rangkong: () => ANIMAL.burung({ color: 0x222, casque: 0xf0b33a, beak: 0xf0d27a, tail: 0xf3f0e8 }),
  flamingo: () => ANIMAL.flamingo(), pelikan: () => ANIMAL.flamingo({ color: 0xf6f4ee, beak: 0xf0a43a, leg: 0x6b6b6b }), burungunta: () => ANIMAL.burungunta(),
  arapaima: () => ANIMAL.ikan({ len: 1.7, h: 0.2, w: 0.15, color: 0x56604a, belly: 0x9a9a80, fin: 0x454c3c, tailColor: 0xb4402e, red: true, dorsalX: -0.4, dorsal: 0.1, dorsalH: 0.6, anal: true, round: true }),
  hiu: () => ANIMAL.ikan({ len: 1.6, h: 0.19, w: 0.17, color: 0x7f8c97, belly: 0xeef0f0, fin: 0x74818c, tailColor: 0x74818c, tipColor: 0x161616, snout: true, shark: true, dorsal: 0.13, dorsalH: 1.3, sweep: 0.45, pec: 0.26 }),
  koi: () => ANIMAL.ikan({ len: 1, h: 0.22, w: 0.15, color: 0xf6f2ea, belly: 0xfbf8f2, fin: 0xf3e2cf, tailColor: 0xf6a35a, patchColor: 0xf07a28, patches: [[0.2, 0.13], [-0.12, 0.12]], dorsal: 0.16, dorsalX: -0.05, dorsalH: 0.45 }),
  penyu: () => ANIMAL.penyu(), aldabra: () => ANIMAL.kurakura(), trenggiling: () => ANIMAL.trenggiling(), soasoa: () => ANIMAL.soasoa(),
  sanca: () => ANIMAL.ular({ color: 0xb8975a, dark: 0x4f3b22, pattern: true }), kobra: () => ANIMAL.ular({ color: 0x4a463a, dark: 0x2a2822, hood: true }),
};

// ============================================================
// CREATE SCENE
// ============================================================
function createScene(container, cb = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Peta 3D Kebun Binatang Surabaya');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 700);
  camera.position.set(8, 118, 128);
  const controls = new MapControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.085; controls.screenSpacePanning = false;
  controls.minDistance = 16; controls.maxDistance = 230; controls.maxPolarAngle = 1.2; controls.minPolarAngle = 0.15;
  controls.target.set(0, 0, 2); controls.zoomSpeed = 1.1; controls.rotateSpeed = 0.55;
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

  // sky
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  const DAY = { top: new THREE.Color('#7ec8ec'), hor: new THREE.Color('#f6e6c4'), fog: new THREE.Color('#e8e7cf'), hemiS: new THREE.Color('#d8f0ff'), hemiG: new THREE.Color('#7d9b52'), hemiI: 1.15, sun: new THREE.Color('#ffe7c0'), sunI: 2.5, exp: 1.05 };
  const NIGHT = { top: new THREE.Color('#070d24'), hor: new THREE.Color('#2a3570'), fog: new THREE.Color('#1a2148'), hemiS: new THREE.Color('#7d93e6'), hemiG: new THREE.Color('#1f2f3a'), hemiI: 0.62, sun: new THREE.Color('#b3c4ff'), sunI: 0.75, exp: 1.3 };
  scene.fog = new THREE.Fog(DAY.fog.clone(), 230, 520);
  function paintSky(top, hor) { const g = skyCanvas.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(1, '#' + hor.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true; }
  paintSky(DAY.top, DAY.hor);

  const hemi = new THREE.HemisphereLight(DAY.hemiS, DAY.hemiG, DAY.hemiI); scene.add(hemi);
  const sun = new THREE.DirectionalLight(DAY.sun, DAY.sunI); sun.position.set(-48, 95, 55); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 70, bottom: -70, near: 10, far: 260 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const WORLD = new Kit(), WIN = new Kit(), NEON = new Kit();
  const dyn = []; // animated things {update(t,dt)}
  const lampPos = [];
  const hitTargets = [];

  // ---------------- BOARD ----------------
  function roundedRect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
  {
    const bw = 124, bh = 104, cx = 1, cz = 0;
    let g = new THREE.ExtrudeGeometry(roundedRect(bw, bh, 7), { depth: 1.4, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(cx, -1.4, cz);
    WORLD.raw(bakeByNormal(g, 0xd9d1bf, 0xb98a5a));
    g = new THREE.ExtrudeGeometry(roundedRect(bw - 0.8, bh - 0.8, 6.6), { depth: 3.4, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(cx, -4.8, cz);
    WORLD.raw(bakeByNormal(g, 0x6e4a32, 0x6e4a32, 0x4a3122));
    g = new THREE.ExtrudeGeometry(roundedRect(bw + 0.4, bh + 0.4, 7.2), { depth: 0.25, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(cx, -1.5, cz);
    WORLD.raw(bakeByNormal(g, 0x8fbf63, 0x8fbf63));
  }

  // ---------------- LAND + LAKES ----------------
  {
    const shape = new THREE.Shape(W.land.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const l of W.lakes) shape.holes.push(new THREE.Path(lakeOutline(l)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: GROUND, bevelEnabled: false, curveSegments: 3 }); g.rotateX(-Math.PI / 2);
    WORLD.raw(bakeByNormal(g, 0x8cc063, 0x9b6b43));
    for (const l of W.lakes) {
      WORLD.raw(bake(flatShapeGeo(new THREE.Shape(lakeOutline(l, 1.02)), 0.02), 0x2c6f7d));
      const ring = new THREE.Shape(lakeOutline(l, 1.16)); ring.holes.push(new THREE.Path(lakeOutline(l, 1.0).reverse()));
      WORLD.raw(bake(flatShapeGeo(ring, GROUND + 0.012), 0xe8d39b));
      const wm = new THREE.Mesh(flatShapeGeo(new THREE.Shape(lakeOutline(l, 1.0)), 0.44), makeWater(l.c, [l.rx, l.rz], { amp: 1 })); wm.receiveShadow = true; wm.renderOrder = 2; scene.add(wm);
      for (const is of l.islands) {
        WORLD.add(GEO.cyl12, 0xe3cf98, is.c[0], 0.42, is.c[1], 0, 0, 0, is.r * 1.12, 0.12, is.r * 1.12);
        const ig = new THREE.CylinderGeometry(is.r, is.r * 1.08, 0.9, 10); ig.translate(is.c[0], 0.45, is.c[1]); WORLD.raw(bakeByNormal(ig, 0x7fb75a, 0xa98a5c));
      }
    }
    // stream (Jembatan Cinta)
    const [a, b] = W.channel; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(len + 1.5, 1.5).rotateX(-Math.PI / 2), makeWater([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [len, 1.2]));
    sm.position.set((a[0] + b[0]) / 2, GROUND + 0.05, (a[1] + b[1]) / 2); sm.rotation.y = -ang; sm.renderOrder = 2; scene.add(sm);
    WORLD.add(GEO.box, 0xe3cf98, (a[0] + b[0]) / 2, GROUND + 0.006, (a[1] + b[1]) / 2, 0, -ang, 0, len + 1.8, 0.01, 2.2);
    // grass patches
    for (let i = 0; i < 70; i++) { const p = [rr(-46, 48), rr(-34, 35)]; if (!inPoly(p, W.land) || inLake(p, 1.5)) continue; WORLD.add(GEO.cyl8, pick([0x80b75a, 0x96c86c, 0x7aae53]), p[0], GROUND + 0.004, p[1], 0, rr(0, 3), 0, rr(1.5, 3.5), 0.01, rr(1.2, 2.6)); }
  }

  // ---------------- ROADS & CITY ----------------
  function ribbon(kit, pts, w, color, y, cap = true) {
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.add(GEO.box, color, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0, L, 0.05, w); }
    if (cap) for (const p of pts) kit.add(GEO.cyl12, color, p[0], y, p[1], 0, 0, 0, w / 2, 0.05, w / 2);
  }
  const roadPaths = [];
  for (const r of W.roads) {
    ribbon(WORLD, r.pts, r.w + 1.4, 0xc8bea9, 0.02); ribbon(WORLD, r.pts, r.w, 0x5d6268, 0.05);
    for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.floor(L / 2.4); const ang = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; WORLD.add(GEO.box, 0xf3eedd, a[0] + (b[0] - a[0]) * t, 0.08, a[1] + (b[1] - a[1]) * t, 0, ang, 0, 1.0, 0.02, 0.12); } }
    roadPaths.push(r);
  }
  // city blocks (outside land, avoid roads)
  function nearRoad(p, pad) { return W.roads.some(r => r.pts.some((a, i) => i < r.pts.length - 1 && segDist(p, a, r.pts[i + 1]) < r.w / 2 + pad)); }
  const cityCols = [0xf2e3c6, 0xe9c9a8, 0xd9e3d0, 0xf4d9b8, 0xe4d7ee, 0xcfe0e8, 0xf0ead8];
  for (let i = 0; i < 260; i++) {
    const p = [rr(-59, 62), rr(-50, 50)]; const w = rr(2.2, 4.5), d = rr(2.2, 4.5);
    if (inPoly(p, W.land) || nearRoad(p, Math.max(w, d) * 0.75 + 0.6)) continue;
    // keep distance from zoo wall
    let minLand = 99; for (let k = 0; k < W.land.length; k++) minLand = Math.min(minLand, segDist(p, W.land[k], W.land[(k + 1) % W.land.length]));
    if (minLand < Math.max(w, d) * 0.7 + 1.2) continue;
    if (Math.abs(p[0] - 45) < 7 && p[1] > 43) continue; // TIJ
    const h = rr(1.2, p[0] > 40 && p[1] < -20 ? 7 : 3.8), col = pick(cityCols), ry = rr(-.15, .15) + (p[0] > 30 && p[1] < -16 ? -0.6 : 0);
    WORLD.add(GEO.box, col, p[0], h / 2, p[1], 0, ry, 0, w, h, d, 0.06);
    if (RAND() > 0.45) WORLD.add(GEO.cone4, pick([0xcf6a45, 0xb9553a, 0x9a6b54]), p[0], h + 0.55, p[1], 0, Math.PI / 4 + ry, 0, Math.max(w, d) * 0.74, 1.1, Math.max(w, d) * 0.74);
    else WORLD.add(GEO.box, 0xbfb6a3, p[0], h + 0.08, p[1], 0, ry, 0, w * 0.9, 0.16, d * 0.9);
    for (let f = 0; f < Math.floor(h / 1.2); f++) WIN.add(GEO.box, 0, p[0], 0.7 + f * 1.15, p[1], 0, ry, 0, w + 0.04, 0.32, d * 0.55);
  }
  // TIJ terminal
  {
    const x = 45, z = 48.2; WORLD.box(0xe9eef0, x, 1.2, z, 13, 2.4, 5.2); WORLD.box(0x2f8f8f, x, 2.6, z, 14, 0.35, 6.0); WORLD.box(0xf0b84a, x - 6, 3.4, z, 1.2, 1.4, 1.2);
    WIN.add(GEO.box, 0, x, 1.3, z, 0, 0, 0, 13.05, 0.6, 4.2);
    const tt = textTexture('TERMINAL JOYOBOYO', { w: 512, h: 72, bg: '#2f8f8f', fg: '#ffffff', font: '800 40px "Bricolage Grotesque", system-ui, sans-serif' });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.25), new THREE.MeshBasicMaterial({ map: tt })); sp.position.set(x, 3.3, z - 3.02); sp.rotation.y = Math.PI; scene.add(sp);
    const sp2 = sp.clone(); sp2.rotation.y = 0; sp2.position.z = z - 3.04; scene.add(sp2);
  }
  // tunnel portal (south gate)
  {
    const x = 45, z = 38.8; WORLD.box(0xd8cfbe, x, 0.6, z, 4.2, 1.2, 2.4); WORLD.box(0x2c3138, x, 0.45, z + 0.2, 2.6, 0.9, 2.2); WORLD.box(0x3fa37a, x, 1.3, z, 4.6, 0.3, 2.8);
    NEON.box(0, x, 1.02, z - 1.22, 2.7, 0.08, 0.05);
  }

  // ---------------- PATHS ----------------
  const PATH_C = 0xebd8a6, CURB_C = 0xccb381;
  const bridgeP = NODES.I;
  for (const e of EDGES) {
    let a = NODES[e.a], b = NODES[e.b];
    if (e.f.s) { // shorten around the bridge
      const [p, q] = e.a === 'I' ? [b, a] : [a, b]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const t = Math.max(0, (L - 1.9) / L); a = p; b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = -Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    WORLD.add(GEO.box, CURB_C, mx, GROUND + 0.02, mz, 0, ang, 0, L, 0.04, 2.25);
    WORLD.add(GEO.box, PATH_C, mx, GROUND + 0.045, mz, 0, ang, 0, L, 0.05, 1.75);
    // lamps
    const n = Math.floor(L / 7); for (let k = 1; k <= n; k++) { const t = k / (n + 1); const px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t; const nx = Math.sin(-ang) * 1.25, nz = Math.cos(-ang) * 1.25; const side = k % 2 ? 1 : -1; lamp(px + nx * side, pz + nz * side); }
  }
  for (const [id, p] of Object.entries(NODES)) { if (id === 'I') continue; WORLD.add(GEO.cyl12, CURB_C, p[0], GROUND + 0.02, p[1], 0, 0, 0, 1.12, 0.04, 1.12); WORLD.add(GEO.cyl12, PATH_C, p[0], GROUND + 0.046, p[1], 0, 0, 0, 0.88, 0.05, 0.88); }
  function lamp(x, z) { WORLD.cyl(0x2f4a3c, x, GROUND + 0.9, z, 0.06, 1.8, 5); WORLD.box(0x2f4a3c, x, GROUND + 1.82, z, 0.34, 0.08, 0.34); WIN.add(GEO.box, 0, x, GROUND + 1.68, z, 0, 0, 0, 0.22, 0.2, 0.22); lampPos.push(x, GROUND + 1.7, z); }
  // Jembatan Cinta (arched bridge, pink rails)
  {
    const J = NODES.J, I2n = NODES.I2; const ang = -Math.atan2(I2n[1] - J[1], I2n[0] - J[0]); const [cx, cz] = bridgeP;
    const g = new THREE.Group(); const k = new Kit();
    for (let i = -4; i <= 4; i++) { const x = i * 0.5, y = GROUND + 0.28 + Math.cos(i / 4 * Math.PI / 2) * 0.55; k.box(0xa66d3f, x, y, 0, 0.48, 0.1, 1.9); k.box(0xef6f93, x, y + 0.45, 0.92, 0.48, 0.07, 0.08); k.box(0xef6f93, x, y + 0.45, -0.92, 0.48, 0.07, 0.08); if (i % 2 === 0) { k.box(0xef6f93, x, y + 0.24, 0.92, 0.07, 0.45, 0.07); k.box(0xef6f93, x, y + 0.24, -0.92, 0.07, 0.45, 0.07); } }
    k.add(GEO.oct, 0xef4f7a, 0, GROUND + 1.55, 0.95, 0, 0, Math.PI / 4, 0.18, 0.18, 0.05);
    const m = k.mesh(); g.add(m); g.position.set(cx, 0, cz); g.rotation.y = ang; scene.add(g);
  }

  // ---------------- WALL ----------------
  const GATES = [[23.5, -7.6], [45, 36], [49.6, 6.5]];
  for (let i = 0; i < W.land.length; i++) {
    const a = W.land[i], b = W.land[(i + 1) % W.land.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.ceil(L / 1.6); const ang = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (GATES.some(g => Math.hypot(g[0] - x, g[1] - z) < 2.6)) continue;
      WORLD.add(GEO.box, 0xefe5d1, x, GROUND + 0.42, z, 0, ang, 0, L / n + 0.02, 0.85, 0.32); WORLD.add(GEO.box, 0x3f7a55, x, GROUND + 0.9, z, 0, ang, 0, L / n + 0.04, 0.1, 0.44);
      if (k % 3 === 0) WORLD.add(GEO.box, 0xe2d5bb, x, GROUND + 0.5, z, 0, ang, 0, 0.42, 1.05, 0.46);
    }
  }

  // ---------------- TREES (instanced) ----------------
  const trees = [];
  const occupied = (p, pad) => {
    if (!inPoly(p, W.land)) return true; if (inLake(p, 1.0 + pad * 0.3)) return true;
    for (const e of EDGES) if (segDist(p, NODES[e.a], NODES[e.b]) < 1.45 + pad) return true;
    for (const z of DATA.zones) { if (z.id === 'perahu' || z.id === 'aoudad') continue; const r = z.rect ? Math.max(z.rect[0], z.rect[1]) * 0.55 : z.r; if (Math.hypot(p[0] - z.pos[0], p[1] - z.pos[1]) < r + 0.7 + pad) return true; }
    for (const q of DATA.pois) if (Math.hypot(p[0] - q.pos[0], p[1] - q.pos[1]) < 1.4 + pad) return true;
    if (segDist(p, W.channel[0], W.channel[1]) < 1.6) return true;
    return false;
  };
  // perimeter belt
  for (let i = 0; i < W.land.length; i++) {
    const a = W.land[i], b = W.land[(i + 1) % W.land.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.floor(L / 1.7);
    const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    for (let k = 0; k < n; k++) { const t = (k + RAND()) / n; for (const inset of [1.3, 2.9]) { let p = [a[0] + (b[0] - a[0]) * t + nx * inset, a[1] + (b[1] - a[1]) * t + nz * inset]; if (!inPoly(p, W.land)) p = [a[0] + (b[0] - a[0]) * t - nx * inset, a[1] + (b[1] - a[1]) * t - nz * inset]; if (GATES.some(g => Math.hypot(g[0] - p[0], g[1] - p[1]) < 4)) continue; if (!occupied(p, -0.4) && RAND() > 0.18) trees.push({ p, s: rr(0.85, 1.35), t: RAND() > 0.82 ? 'cone' : 'round' }); } }
  }
  for (let i = 0; i < 1400 && trees.length < 560; i++) { const p = [rr(-47, 49), rr(-36, 36)]; if (!occupied(p, 0) && !trees.some(t => Math.hypot(t.p[0] - p[0], t.p[1] - p[1]) < 1.5)) trees.push({ p, s: rr(0.75, 1.3), t: RAND() > 0.86 ? 'cone' : RAND() > 0.93 ? 'palm' : 'round' }); }
  for (const l of W.lakes) for (const is of l.islands) if (is.kind === 'bekantan') for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; trees.push({ p: [is.c[0] + Math.cos(a) * is.r * 0.55, is.c[1] + Math.sin(a) * is.r * 0.55], s: rr(0.8, 1.05), t: 'round', y: 0.9 }); }
  // street trees in city
  for (const r of W.roads) for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let k = 0; k < L / 4; k++) { const t = (k + .5) / (L / 4); for (const s of [1, -1]) { const p = [a[0] + (b[0] - a[0]) * t + nx * s * (r.w / 2 + 1.3), a[1] + (b[1] - a[1]) * t + nz * s * (r.w / 2 + 1.3)]; if (inPoly(p, W.land) || nearRoad(p, 0.6) || Math.abs(p[0]) > 60 || Math.abs(p[1]) > 50) continue; trees.push({ p, s: rr(.7, .95), t: 'round', y: 0 }); } } }
  {
    const round = trees.filter(t => t.t === 'round'), cone = trees.filter(t => t.t === 'cone'), palm = trees.filter(t => t.t === 'palm');
    const tmat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.95 });
    const mk = (geo, n) => { const m = new THREE.InstancedMesh(geo, tmat, n); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
    const trunkG = new THREE.CylinderGeometry(0.13, 0.2, 1, 5); trunkG.translate(0, 0.5, 0);
    const trunks = mk(trunkG, trees.length), canA = mk(GEO.ico, round.length), canB = mk(GEO.ico, round.length), cones = mk(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), cone.length * 2);
    const palmLeaf = new THREE.BoxGeometry(1.3, 0.05, 0.35).translate(0.65, 0, 0); const palms = mk(palmLeaf, palm.length * 6);
    const greens = [0x5f9e43, 0x6bab47, 0x4f8c3c, 0x78b450, 0x5a963f, 0x87bf55];
    const c = new THREE.Color(); let ti = 0, ri = 0, ci = 0, pi = 0;
    for (const t of trees) {
      const y0 = t.y !== undefined ? t.y : GROUND; const h = t.t === 'palm' ? 2.6 * t.s : t.t === 'cone' ? 0.8 * t.s : 1.0 * t.s;
      _m.compose(_v.set(t.p[0], y0, t.p[1]), _q.setFromEuler(_e.set(0, 0, t.t === 'palm' ? 0.12 : 0)), _s.set(t.s, h, t.s)); trunks.setMatrixAt(ti, _m); trunks.setColorAt(ti++, c.set(t.t === 'palm' ? 0xa08055 : 0x7a5638));
      if (t.t === 'round') {
        const r = 1.05 * t.s; _m.compose(_v.set(t.p[0], y0 + h + r * 0.6, t.p[1]), _q.setFromEuler(_e.set(rr(0, 1), rr(0, 3), 0)), _s.set(r, r * 0.92, r)); canA.setMatrixAt(ri, _m); canA.setColorAt(ri, c.set(pick(greens)));
        _m.compose(_v.set(t.p[0] + rr(-.5, .5), y0 + h + r * 1.15, t.p[1] + rr(-.5, .5)), _q.setFromEuler(_e.set(rr(0, 1), rr(0, 3), 0)), _s.setScalar(r * 0.62)); canB.setMatrixAt(ri, _m); canB.setColorAt(ri++, c.offsetHSL(0, 0, 0.05));
      } else if (t.t === 'cone') {
        for (let k = 0; k < 2; k++) { _m.compose(_v.set(t.p[0], y0 + h + k * 0.9 * t.s, t.p[1]), _q.identity(), _s.set(0.95 * t.s * (1 - k * 0.3), 1.6 * t.s, 0.95 * t.s * (1 - k * 0.3))); cones.setMatrixAt(ci, _m); cones.setColorAt(ci++, c.set(0x3f7d45).offsetHSL(0, 0, k * 0.04)); }
      } else {
        for (let k = 0; k < 6; k++) { _m.compose(_v.set(t.p[0] + 0.3, y0 + h, t.p[1]), _q.setFromEuler(_e.set(0, k / 6 * TAU, -0.35)), _s.setScalar(t.s)); palms.setMatrixAt(pi, _m); palms.setColorAt(pi++, c.set(k % 2 ? 0x5d9f3e : 0x4c8a35)); }
      }
    }
    for (const m of [trunks, canA, canB, cones, palms]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---------------- ZONES ----------------
  const zoneGroups = {};
  function fenceRing(k, x, z, r, color = 0x8a5f3a, h = 0.55) { const n = Math.max(10, Math.floor(r * TAU / 1.1)); for (let i = 0; i < n; i++) { const a = i / n * TAU; k.box(color, x + Math.cos(a) * r, GROUND + h / 2, z + Math.sin(a) * r, 0.09, h, 0.09); } const tg = new THREE.TorusGeometry(r, 0.05, 3, Math.max(16, n)); k.add(tg, color, x, GROUND + h * 0.85, z, Math.PI / 2, 0, 0); k.add(tg, color, x, GROUND + h * 0.45, z, Math.PI / 2, 0, 0); }
  function fenceRect(k, x, z, w, d, color = 0x8a5f3a, h = 0.55) { const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const ang = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (const yy of [0.85, 0.45]) k.add(GEO.box, color, x + (a[0] + b[0]) / 2, GROUND + h * yy, z + (a[1] + b[1]) / 2, 0, ang, 0, L, 0.07, 0.07); const n = Math.ceil(L / 1.1); for (let j = 0; j <= n; j++) k.box(color, x + a[0] + (b[0] - a[0]) * j / n, GROUND + h / 2, z + a[1] + (b[1] - a[1]) * j / n, 0.09, h, 0.09); } }
  function disc(k, color, x, z, r, y = 0.01, seg = 20) { k.add(GEO['cyl' + seg] || GEO.cyl20, color, x, GROUND + y, z, 0, 0, 0, r, 0.04, r); }
  function rock(k, x, z, s, c = 0x9a9389) { k.add(GEO.dod, c, x, GROUND + s * 0.4, z, rr(0, 3), rr(0, 3), rr(0, 3), s, s * 0.75, s, 0.08); }
  function hut(k, x, z, w, d, h, wall, roof, ry = 0, winKit) { k.add(GEO.box, wall, x, GROUND + h / 2, z, 0, ry, 0, w, h, d); k.add(GEO.cone4, roof, x, GROUND + h + h * 0.38, z, 0, Math.PI / 4 + ry, 0, Math.hypot(w, d) * 0.62, h * 0.76, Math.hypot(w, d) * 0.62); if (winKit) winKit.add(GEO.box, 0, x, GROUND + h * 0.55, z, 0, ry, 0, w + 0.03, h * 0.28, d * 0.5); }
  function pond(x, z, rx, rz, y = 0.08) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), makeWater([x, z], [rx, rz])); m.scale.set(rx, 1, rz); m.position.set(x, GROUND + y, z); m.renderOrder = 2; scene.add(m); WORLD.add(GEO.cyl20, 0xd9c590, x, GROUND + 0.012, z, 0, 0, 0, rx + 0.35, 0.03, rz + 0.35); }
  function moat(x, z, r) { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.7, r, 36).rotateX(-Math.PI / 2), makeWater([x, z], [r, r], { deep: 0x3a9db0 })); m.position.set(x, GROUND + 0.07, z); m.renderOrder = 2; scene.add(m); }

  const animals = [];
  function spawn(type, zoneId, area, n = 1, opts = {}) {
    for (let i = 0; i < n; i++) {
      const make = MODEL[type]; if (!make) continue; const o = make(); const s = (opts.scale || 1) * (opts.scales ? opts.scales[i] || 1 : 1); o.scale.setScalar(s);
      const p = randomIn(area); o.position.set(p[0], (opts.y !== undefined ? opts.y : GROUND), p[1]); o.rotation.y = rr(0, TAU); scene.add(o);
      animals.push({ o, type, zone: zoneId, area, speed: (opts.speed || 0.5) * rr(0.8, 1.2), target: randomIn(area), wait: rr(0, 3), phase: rr(0, 10), static: !!opts.static, y: o.position.y });
    }
  }
  function randomIn(a) { if (a.rect) return [a.c[0] + rr(-a.rect[0] / 2, a.rect[0] / 2), a.c[1] + rr(-a.rect[1] / 2, a.rect[1] / 2)]; const r = Math.sqrt(RAND()) * a.r, t = rr(0, TAU); return [a.c[0] + Math.cos(t) * r, a.c[1] + Math.sin(t) * r]; }

  const Z = (id) => ZONE[id];
  // build per zone
  const B = {
    gerbang(z) {
      const k = WORLD; const dir = [7 / 7.28, -2 / 7.28]; const [gx, gz] = [23.5, -7.6]; const ang = -Math.atan2(dir[1], dir[0]);
      for (const s of [-1, 1]) { const px = gx + dir[0] * 2.5 * s, pz = gz + dir[1] * 2.5 * s; k.add(GEO.box, 0xf2eadb, px, GROUND + 1.5, pz, 0, ang, 0, 0.9, 3, 0.9); k.add(GEO.box, 0x2e7b55, px, GROUND + 3.1, pz, 0, ang, 0, 1.1, 0.25, 1.1); k.add(GEO.cone4, 0xf0b84a, px, GROUND + 3.55, pz, 0, ang + Math.PI / 4, 0, 0.6, 0.7, 0.6); }
      k.add(GEO.box, 0x2e7b55, gx, GROUND + 3.15, gz, 0, ang, 0, 5.6, 0.7, 0.5);
      const tex = textTexture('KEBUN BINATANG SURABAYA', { w: 1024, h: 120, bg: '#2e7b55', fg: '#ffd25a', font: '800 64px "Bricolage Grotesque", system-ui, sans-serif' });
      const nrm = [-dir[1], dir[0]]; for (const s of [1, -1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.62), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.set(gx + nrm[0] * 0.27 * s, GROUND + 3.15, gz + nrm[1] * 0.27 * s); pl.rotation.y = ang + (s > 0 ? 0 : Math.PI); scene.add(pl); }
      // plaza Sura & Baya outside
      k.add(GEO.cyl20, 0xe6dcc8, 25.4, 0.07, -12.4, 0, 0, 0, 4.8, 0.08, 4.0);
      k.add(GEO.cyl12, 0xd7cbb3, 27, 0.4, -14, 0, 0, 0, 1.5, 0.7, 1.5); k.add(GEO.cyl12, 0xc4b79c, 27, 0.8, -14, 0, 0, 0, 1.25, 0.12, 1.25);
      // shark (Sura)
      const sh = new Kit(); sh.ball(0x8ea7b6, 0, 0, 0, 0.95, 0.32, 0.3, GEO.ico1); sh.add(GEO.cone4, 0x7d95a3, -0.95, 0.2, 0, 0, 0, 0.9, 0.08, 0.55, 0.3); sh.add(GEO.cone4, 0x7d95a3, 0.05, 0.42, 0, 0, 0, -0.3, 0.05, 0.45, 0.2); sh.box(0xf3f0e8, 0.55, -0.12, 0, 0.45, 0.1, 0.32); sh.ball(0x111, 0.7, 0.08, 0.2, 0.04); sh.ball(0x111, 0.7, 0.08, -0.2, 0.04);
      const shm = sh.mesh(); shm.position.set(26.6, 2.0, -14.2); shm.rotation.set(0.2, -0.4, 0.75); scene.add(shm);
      // crocodile (Baya)
      const cr = new Kit(); cr.add(GEO.cap, 0x5f7d3b, 0, 0, 0, 0, 0, Math.PI / 2, 0.22, 0.9, 0.26); cr.add(GEO.box, 0x5f7d3b, 0.85, 0.02, 0, 0, 0, 0, 0.6, 0.16, 0.28); cr.add(new THREE.ConeGeometry(0.2, 1, 6), 0x55713a, -1.0, 0, 0, 0, 0, Math.PI / 2, 1, 0.9, 1); for (let i = 0; i < 6; i++) cr.box(0x4a6332, -0.5 + i * 0.22, 0.24, 0, 0.08, 0.08, 0.08); cr.ball(0xe8d24a, 0.68, 0.14, 0.12, 0.05); cr.ball(0xe8d24a, 0.68, 0.14, -0.12, 0.05);
      const crm = cr.mesh(); crm.position.set(27.5, 1.95, -13.8); crm.rotation.set(-0.2, 2.6, 0.8); scene.add(crm);
      // ticket booths
      hut(WORLD, 21.6, -10.6, 1.6, 1.2, 1.2, 0xf2eadb, 0x2e7b55, 0.28, WIN); hut(WORLD, 25.6, -11.6, 1.6, 1.2, 1.2, 0xf2eadb, 0x2e7b55, 0.28, WIN);
    },
    selatan(z) { const k = WORLD; const [gx, gz] = [45, 36]; for (const s of [-1, 1]) { k.box(0xf2eadb, gx + s * 2.2, GROUND + 1.1, gz, 0.7, 2.2, 0.7); k.box(0x2e7b55, gx + s * 2.2, GROUND + 2.3, gz, 0.9, 0.2, 0.9); } k.box(0x2e7b55, gx, GROUND + 2.35, gz, 4.8, 0.5, 0.4); hut(k, 47, 34.3, 1.4, 1.2, 1.1, 0xf2eadb, 0x2e7b55, 0, WIN); },
    pos12(z) { const k = WORLD; const [x, zz] = z.pos; k.box(0x6b7077, x, GROUND + 0.02, zz, 6.4, 0.06, 5.2); for (let i = 0; i < 5; i++) k.box(0xf3eedd, x - 2.6 + i * 1.3, GROUND + 0.06, zz - 1.2, 0.06, 0.02, 1.9); for (let i = 0; i < 5; i++) k.box(0xf3eedd, x - 2.6 + i * 1.3, GROUND + 0.06, zz + 1.4, 0.06, 0.02, 1.9);
      const cols = [0xd94a3a, 0x3b6fc6, 0xf1efe8, 0x2b2b2b, 0xe9b949, 0x9aa3ab]; for (let i = 0; i < 7; i++) { const cx = x - 1.95 + (i % 4) * 1.3, cz = zz + (i < 4 ? -1.2 : 1.4); car(k, cx, cz, Math.PI / 2, pick(cols)); }
      hut(k, x + 3.2, zz - 3.0, 1.2, 1.0, 1.0, 0xf2eadb, 0x2e7b55, 0, WIN); },
    aviary(z) {
      const [x, zz] = z.pos, r = z.r; disc(WORLD, 0x86bb5c, x, zz, r, 0.012); pond(x + 1.2, zz + 1.2, 1.8, 1.3);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; WORLD.ball(pick([0x5f9e43, 0x4f8c3c]), x + Math.cos(a) * r * 0.55, GROUND + 1.6, zz + Math.sin(a) * r * 0.55, 0.9, 0.85, 0.9); WORLD.cyl(0x7a5638, x + Math.cos(a) * r * 0.55, GROUND + 0.6, zz + Math.sin(a) * r * 0.55, 0.12, 1.2, 5); }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide }));
      dome.position.set(x, GROUND, zz); dome.scale.y = 0.72; scene.add(dome);
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r, 2)), new THREE.LineBasicMaterial({ color: 0xf5f1e6, transparent: true, opacity: 0.7 }));
      const pos = wire.geometry.attributes.position; const keep = []; for (let i = 0; i < pos.count; i += 2) { if (pos.getY(i) >= -0.05 && pos.getY(i + 1) >= -0.05) keep.push(pos.getX(i), pos.getY(i), pos.getZ(i), pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1)); }
      wire.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); wire.position.set(x, GROUND, zz); wire.scale.y = 0.72; scene.add(wire);
      WORLD.add(new THREE.TorusGeometry(r, 0.12, 3, 40), 0xf5f1e6, x, GROUND + 0.05, zz, Math.PI / 2, 0, 0);
      // flock
      for (let i = 0; i < 14; i++) { const b = birdMesh(pick([0xf4f2ee, 0xf28aa0, 0x2b2b2b, 0xe9b949])); scene.add(b); const rad = rr(1.2, r * 0.8), h = rr(1.2, 2.8), sp = rr(0.5, 1.0) * (RAND() > 0.5 ? 1 : -1), ph = rr(0, TAU);
        dyn.push((t) => { const a = ph + t * sp * 0.6; b.position.set(x + Math.cos(a) * rad, GROUND + h + Math.sin(t * 2 + ph) * 0.2, zz + Math.sin(a) * rad); b.rotation.y = -a - (sp > 0 ? 0 : Math.PI); b.userData.wl.rotation.x = Math.sin(t * 14 + ph) * 0.7; b.userData.wr.rotation.x = -Math.sin(t * 14 + ph) * 0.7; }); }
      spawn('pelikan', 'aviary', { c: [x + 1.2, zz + 2.6], r: 0.8 }, 2, { speed: 0.15 });
      // giant nest photo spot
      WORLD.add(new THREE.TorusGeometry(1.1, 0.35, 5, 14), 0x8b6234, -17, GROUND + 0.35, -23.5, Math.PI / 2, 0, 0); WORLD.add(GEO.cyl12, 0x9b7040, -17, GROUND + 0.2, -23.5, 0, 0, 0, 1.05, 0.3, 1.05); for (let i = 0; i < 3; i++) WORLD.ball(0xf4ecd8, -17 + rr(-.4, .4), GROUND + 0.55, -23.5 + rr(-.4, .4), 0.28, 0.36, 0.28, GEO.ico1);
    },
    aves(z) {
      const [x, zz] = z.pos; const cages = [[-2.4, -1.6], [0, -2.2], [2.4, -1.6], [-2.6, 1.0], [2.6, 1.0]];
      const birdsIn = ['jalakbali', 'rangkong', 'kakatua', 'jalakbali', 'rangkong'];
      cages.forEach(([dx, dz], i) => { const cx = x + dx, cz = zz + dz; WORLD.box(0x86bb5c, cx, GROUND + 0.03, cz, 2, 0.06, 1.6); WORLD.box(0xa9c39a, cx, GROUND + 1.62, cz, 2.1, 0.05, 1.7); const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 1.6, 1.6, 4, 2, 3)), new THREE.LineBasicMaterial({ color: 0x2f4a3c, transparent: true, opacity: 0.55 })); cage.position.set(cx, GROUND + 0.8, cz); scene.add(cage); WORLD.cyl(0x7a5638, cx + 0.4, GROUND + 0.5, cz, 0.05, 1.0, 5); WORLD.box(0x7a5638, cx + 0.1, GROUND + 0.9, cz, 0.9, 0.05, 0.05); spawn(birdsIn[i], 'aves', { c: [cx, cz], r: 0.5 }, 2, { speed: 0.1, scale: 1.3 }); });
      pond(x, zz + 2.6, 1.9, 0.9); spawn('flamingo', 'aves', { c: [x, zz + 2.6], r: 1.2 }, 4, { speed: 0.12 });
      spawn('burungunta', 'aves', { c: [x - 2.5, zz + 3.2], r: 0.4 }, 1, { speed: 0.1, scale: 0.75 });
    },
    menara(z) { const [x, zz] = z.pos; const k = WORLD; k.cyl(0xe9dfc9, x, GROUND + 0.25, zz, 1.5, 0.5, 8); k.add(new THREE.CylinderGeometry(0.85, 1.05, 1, 8), 0xf4ede0, x, GROUND + 2.7, zz, 0, 0, 0, 1, 4.6, 1); for (let f = 0; f < 3; f++) WIN.add(new THREE.CylinderGeometry(0.88, 0.98, 1, 8), 0, x, GROUND + 1.4 + f * 1.35, zz, 0, 0.2, 0, 1, 0.35, 1); k.cyl(0xd0573b, x, GROUND + 5.1, zz, 1.25, 0.25, 8); k.cone(0xd0573b, x, GROUND + 6.1, zz, 1.25, 1.8, 8); k.cyl(0x444, x, GROUND + 7.4, zz, 0.03, 1, 5); k.box(0xd23b3b, x + 0.25, GROUND + 7.7, zz, 0.45, 0.28, 0.02); k.box(0xf4ede0, x + 0.25, GROUND + 7.5, zz, 0.45, 0.14, 0.021); },
    perahu(z) {
      const [dx, dz] = NODES.H; const ang = Math.atan2(-13 - dz, -17 - dx);
      for (let i = 0; i < 4; i++) WORLD.add(GEO.box, 0xa06b40, dx - 1.2 - i * 0.7, GROUND - 0.05, dz - 0.6 - i * 0.25, 0, -ang, 0, 0.7, 0.12, 1.6);
      hut(WORLD, dx + 1.3, dz - 1.9, 1.3, 1.1, 1.0, 0xf2eadb, 0x2b8ba3, 0, WIN);
      const l = W.lakes[0];
      for (let i = 0; i < 4; i++) { const boat = swanBoat(i); scene.add(boat); const ph = i / 4 * TAU; dyn.push((t) => { const a = ph + t * 0.07; const x = l.c[0] + Math.cos(a) * (l.rx - 2.1), zz = l.c[1] + Math.sin(a) * (l.rz - 1.7); boat.position.set(x, 0.45 + Math.sin(t * 2 + i) * 0.03, zz); boat.rotation.y = -a - Math.PI; }); }
      const is = l.islands[0]; spawn('bekantan', 'perahu', { c: is.c, r: is.r * 0.6 }, 4, { y: 0.9, speed: 0.12, scale: 1.25 });
      spawn('rusa', 'perahu', { c: is.c, r: is.r * 0.45 }, 1, { y: 0.9, speed: 0.1, scale: 0.75 });
      WORLD.box(0x8a5f3a, is.c[0] - 0.8, 1.5, is.c[1] + 0.3, 1.2, 0.08, 0.9); for (const [a, b] of [[-0.5, 0.4], [0.5, 0.4], [-0.5, -0.4], [0.5, -0.4]]) WORLD.cyl(0x8a5f3a, is.c[0] - 0.8 + a, 1.2, is.c[1] + 0.3 + b, 0.05, 0.65, 5);
    },
    aoudad(z) { const is = W.lakes[1].islands[0]; const [x, zz] = is.c; rock(WORLD, x, zz, 1.4, 0x9b8b76); rock(WORLD, x + 0.4, zz - 0.3, 1.0, 0xa89a85); WORLD.add(GEO.dod, 0x8f816e, x - 0.2, 1.9, zz, 0.4, 0.2, 0.1, 0.9, 0.8, 0.9); spawn('rusa', 'aoudad', { c: [x - 0.3, zz + 0.4], r: 0.5 }, 2, { y: 1.2, speed: 0.08, scale: 0.8 }); animals.slice(-2).forEach(a => { a.o.traverse(m => { if (m.isMesh) { const col = m.geometry.attributes.color; for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * 1.2 + 0.08, col.getY(i) * 1.1 + 0.05, col.getZ(i) * 0.9); } }); }); spawn('monyet', 'aoudad', { c: [x + 0.8, zz - 0.6], r: 0.3 }, 1, { y: 0.9, speed: 0.05, scale: 1.2 }); },
    panggung(z) {
      const [x, zz] = z.pos; const k = WORLD; k.box(0xf1e6cf, x, GROUND + 1.0, zz, 4.6, 2.0, 3.2); const roof = new THREE.CylinderGeometry(1.7, 1.7, 4.8, 10, 1, false, 0, Math.PI); roof.rotateZ(Math.PI / 2); k.add(roof, 0xe0663a, x, GROUND + 2.0, zz, 0, 0, 0, 1, 0.55, 1);
      NEON.box(0, x, GROUND + 1.0, zz + 1.62, 3.4, 1.2, 0.05);
      const dk = new Kit(); const c = 0x6fb35a; dk.add(GEO.cap, c, 0, 0.9, 0, 0, 0, 1.2, 0.35, 0.6, 0.3); dk.add(GEO.box, c, 0.55, 1.45, 0, 0, 0, -0.2, 0.6, 0.35, 0.35); dk.box(0xffffff, 0.75, 1.36, 0, 0.3, 0.04, 0.3); dk.add(new THREE.ConeGeometry(0.22, 1, 6), c, -0.75, 0.55, 0, 0, 0, 2.0, 1, 1.0, 1); dk.add(GEO.cyl5, c, 0.05, 0.4, 0.15, 0, 0, 0.2, 0.09, 0.8, 0.09); dk.add(GEO.cyl5, c, 0.05, 0.4, -0.15, 0, 0, -0.2, 0.09, 0.8, 0.09); dk.ball(0x111, 0.7, 1.58, 0.15, 0.04); dk.ball(0x111, 0.7, 1.58, -0.15, 0.04); for (let i = 0; i < 5; i++) dk.add(GEO.cone4, 0xf0b84a, -0.4 + i * 0.2, 1.2 - i * 0.1, 0, 0, 0, 0.3, 0.07, 0.2, 0.07);
      const dino = dk.mesh(); dino.position.set(x + 2.6, GROUND, zz + 2.4); dino.rotation.y = -0.8; dino.scale.setScalar(1.15); scene.add(dino); dyn.push(t => { dino.rotation.y = -0.8 + Math.sin(t * 0.7) * 0.15; });
    },
    unta(z) { const [x, zz] = z.pos; disc(WORLD, 0xe7cf95, x, zz, z.r); fenceRing(WORLD, x, zz, z.r, 0x9a6b42); spawn('unta', 'unta', { c: z.pos, r: z.r - 1 }, 2, { speed: 0.35 }); },
    komodo(z) {
      const [x, zz] = z.pos; const w = 7.4, d = 5.6; WORLD.box(0xd9c08a, x, GROUND + 0.02, zz, w, 0.05, d);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const cx = x - w / 2 + w / 8 + i * w / 4, cz = zz - d / 4 + j * d / 2; WORLD.box(0xccb07a, cx, GROUND + 0.04, cz, w / 4 - 0.25, 0.05, d / 2 - 0.25); rock(WORLD, cx + rr(-.4, .4), cz + rr(-.3, .3), 0.35, 0x8d8579); }
      for (let i = 0; i <= 4; i++) WORLD.box(0xe9dfc9, x - w / 2 + i * w / 4, GROUND + 0.25, zz, 0.12, 0.5, d); for (const s of [-1, 0, 1]) WORLD.box(0xe9dfc9, x, GROUND + 0.25, zz + s * d / 2, w, 0.5, 0.12);
      WORLD.box(0x3f7a55, x, GROUND + 0.52, zz - d / 2, w + 0.1, 0.06, 0.2);
      hut(WORLD, x - w / 2 + 0.8, zz - d / 2 - 1.3, 1.6, 1.1, 1.0, 0xf2eadb, 0x5b7b45, 0, WIN);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0 || i === 1) { const cx = x - w / 2 + w / 8 + i * w / 4, cz = zz - d / 4 + j * d / 2; spawn('komodo', 'komodo', { rect: [w / 4 - 0.9, d / 2 - 0.9], c: [cx, cz] }, 1, { speed: 0.12, scale: i === 1 && j === 0 ? 1.5 : 1.15 }); }
    },
    reptil(z) { const [x, zz] = z.pos; hut(WORLD, x - 1.1, zz - 1.0, 3.2, 2.2, 1.6, 0xe5dcc3, 0x4f8a4a, 0, WIN); WORLD.box(0x2f4a3c, x - 1.1, GROUND + 0.6, zz + 0.12, 1.0, 1.0, 0.05); pond(x + 1.3, zz + 1.4, 1.8, 1.2); rock(WORLD, x + 2.6, zz + 1.6, 0.4); spawn('buaya', 'reptil', { c: [x + 1.3, zz + 1.4], r: 0.8 }, 2, { y: GROUND - 0.08, speed: 0.04 }); },
    kucing(z) {
      const [x, zz] = z.pos; disc(WORLD, 0xa9b86a, x, zz, z.r - 0.6); moat(x, zz, z.r); WORLD.add(new THREE.TorusGeometry(z.r + 0.05, 0.16, 3, 40), 0xe9dfc9, x, GROUND + 0.3, zz, Math.PI / 2, 0, 0);
      WORLD.box(0xe9dfc9, x, GROUND + 0.5, zz, 0.18, 1.0, (z.r - 0.6) * 2);
      rock(WORLD, x - 1.6, zz - 1.2, 0.9); rock(WORLD, x + 1.8, zz + 1, 0.8); rock(WORLD, x + 1.2, zz - 1.6, 0.6); WORLD.ball(0x5a963f, x - 2, zz + 1.6, 0.8);
      spawn('harimau', 'kucing', { c: [x - 1.8, zz + 0.3], r: 1.4 }, 1, { speed: 0.4 }); spawn('harimauputih', 'kucing', { c: [x - 1.6, zz - 0.8], r: 1.0 }, 1, { speed: 0.35 }); spawn('singa', 'kucing', { c: [x + 1.8, zz + 0.2], r: 1.4 }, 2, { speed: 0.25, scales: [1.1, 0.7] });
    },
    primata(z) { const [x, zz] = z.pos; disc(WORLD, 0x7fb35a, x, zz, z.r - 0.6); moat(x, zz, z.r);
      for (const [dx, dz] of [[-1.2, -1], [1.3, 0.6], [0, 1.6]]) { for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) WORLD.cyl(0x8a5f3a, x + dx + a, GROUND + 1.0, zz + dz + b, 0.06, 2.0, 5); WORLD.box(0xa06b40, x + dx, GROUND + 1.9, zz + dz, 1.0, 0.1, 1.0); WORLD.add(GEO.cyl5, 0xc9b27e, x + dx + 0.5, GROUND + 1.2, zz + dz, 0, 0, 0.6, 0.03, 1.6, 0.03); }
      spawn('orangutan', 'primata', { c: [x - 1.2, zz - 1], r: 0.4 }, 1, { y: GROUND + 1.95, speed: 0.05, scale: 1.1 }); spawn('orangutan', 'primata', { c: [x + 0.2, zz - 0.3], r: 1.4 }, 1, { speed: 0.12 }); spawn('monyet', 'primata', { c: [x + 1.3, zz + 0.6], r: 0.35 }, 2, { y: GROUND + 1.95, speed: 0.05, scale: 1.2 }); spawn('monyet', 'primata', { c: [x, zz + 1.6], r: 0.3 }, 1, { y: GROUND + 1.95, speed: 0.05, scale: 1.2 }); },
    gajah(z) { const [x, zz] = z.pos; disc(WORLD, 0xb8946a, x, zz, z.r); fenceRing(WORLD, x, zz, z.r, 0x6f4a2c, 0.7); pond(x + 2, zz - 1.8, 1.7, 1.1); hut(WORLD, x - 3, zz + 2.6, 2.4, 1.8, 1.6, 0xd9c7a2, 0x8a5a32, 0.3, null); rock(WORLD, x - 1, zz - 3, 0.6);
      spawn('gajah', 'gajah', { c: [x - 0.5, zz], r: 3 }, 1, { speed: 0.25, scale: 1.15 }); spawn('gajah', 'gajah', { c: [x + 0.5, zz + 0.5], r: 3 }, 1, { speed: 0.3, scale: 0.6 }); spawn('gajah', 'gajah', { c: [x, zz], r: 3 }, 1, { speed: 0.22, scale: 1.05 }); },
    gokart(z) { const [x, zz] = z.pos; const tr = new THREE.Shape(); tr.absellipse(0, 0, 3.6, 2.6, 0, TAU); const hole = new THREE.Path(); hole.absellipse(0, 0, 2.2, 1.3, 0, TAU, true); tr.holes.push(hole); const g = flatShapeGeo(tr, GROUND + 0.05); g.translate(x, 0, zz); WORLD.raw(bake(g, 0x4a4f55)); disc(WORLD, 0x8cc063, x, zz, 1.0);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; WORLD.cyl(i % 2 ? 0xd94a3a : 0xf3f0e8, x + Math.cos(a) * 3.85, GROUND + 0.15, zz + Math.sin(a) * 2.85, 0.16, 0.3, 8); }
      for (let i = 0; i < 2; i++) { const kk = new Kit(); kk.box(i ? 0x3b6fc6 : 0xf0b84a, 0, 0.15, 0, 0.6, 0.15, 0.36); kk.box(0x222, 0.2, 0.08, 0.2, 0.14, 0.14, 0.06); kk.box(0x222, -0.2, 0.08, 0.2, 0.14, 0.14, 0.06); kk.box(0x222, 0.2, 0.08, -0.2, 0.14, 0.14, 0.06); kk.box(0x222, -0.2, 0.08, -0.2, 0.14, 0.14, 0.06); kk.ball(0xf3f0e8, -0.05, 0.38, 0, 0.12); const kart = kk.mesh(); scene.add(kart); dyn.push(t => { const a = t * (0.9 + i * 0.15) + i * 2; kart.position.set(x + Math.cos(a) * 2.9, GROUND + 0.05, zz + Math.sin(a) * 1.95); kart.rotation.y = -a - Math.PI / 2; }); } },
    sabana(z) { const [x, zz] = z.pos, [w, d] = z.rect; WORLD.box(0xd9c27f, x, GROUND + 0.02, zz, w, 0.05, d); WORLD.box(0xc6b06b, x - 2, GROUND + 0.03, zz + 1, w * 0.4, 0.05, d * 0.4); fenceRect(WORLD, x, zz, w, d, 0x8a5f3a, 0.6);
      for (const [dx, dz] of [[-4, -2.5], [3.5, 2.6], [4, -2.8]]) { WORLD.cyl(0x7a5638, x + dx, GROUND + 1.1, zz + dz, 0.12, 2.2, 5); WORLD.add(GEO.cyl8, 0x6f9e3f, x + dx, GROUND + 2.35, zz + dz, 0, 0, 0, 1.4, 0.35, 1.1); }
      // viewing platform (feeding jerapah)
      WORLD.box(0xa06b40, x + w / 2 + 0.4, GROUND + 1.6, zz - 1.2, 1.4, 0.12, 2.2); for (const [a, b] of [[-0.6, -1], [0.6, -1], [-0.6, 1], [0.6, 1]]) WORLD.cyl(0x8a5f3a, x + w / 2 + 0.4 + a, GROUND + 0.8, zz - 1.2 + b, 0.06, 1.6, 5);
      const area = { rect: [w - 1.5, d - 1.5], c: [x, zz] }; spawn('jerapah', 'sabana', area, 2, { speed: 0.28, scales: [1, 0.85] }); spawn('zebra', 'sabana', area, 3, { speed: 0.4 }); spawn('burungunta', 'sabana', area, 2, { speed: 0.45 }); },
    kudanil(z) { const [x, zz] = z.pos; disc(WORLD, 0x9fb46a, x, zz, z.r); pond(x - 0.6, zz - 0.3, 2.4, 1.6); fenceRing(WORLD, x, zz, z.r, 0x8a5f3a);
      spawn('kudanil', 'kudanil', { c: [x - 0.6, zz - 0.3], r: 1.0 }, 1, { y: GROUND - 0.45, speed: 0.06, scale: 1.1 }); spawn('kudanil', 'kudanil', { c: [x - 1.0, zz + 0.2], r: 0.8 }, 1, { y: GROUND - 0.55, speed: 0.05, scale: 0.75 }); spawn('babi', 'kudanil', { c: [x + 2.4, zz + 1.4], r: 0.8 }, 2, { speed: 0.3 }); },
    herbivora(z) { const [x, zz] = z.pos; disc(WORLD, 0x9fca6c, x, zz, z.r); fenceRing(WORLD, x, zz, z.r, 0x8a5f3a); hut(WORLD, x - 2.4, zz - 1.8, 1.4, 1.1, 0.9, 0xd9c7a2, 0x8a5a32, 0.5, null); spawn('banteng', 'herbivora', { c: z.pos, r: z.r - 1.2 }, 2, { speed: 0.25 }); spawn('rusa', 'herbivora', { c: z.pos, r: z.r - 1.2 }, 3, { speed: 0.3 }); },
    beruang(z) { const [x, zz] = z.pos; disc(WORLD, 0xa58a62, x, zz, z.r); fenceRing(WORLD, x, zz, z.r, 0x6f4a2c, 0.7); rock(WORLD, x - 1, zz - 0.8, 0.8); rock(WORLD, x + 1.2, zz + 0.6, 0.6); WORLD.cyl(0x7a5638, x + 0.6, GROUND + 1.0, zz - 1.2, 0.12, 2, 5); WORLD.ball(0x5f9e43, x + 0.6, GROUND + 2.3, zz - 1.2, 0.9);
      spawn('beruang', 'beruang', { c: z.pos, r: z.r - 1 }, 2, { speed: 0.3 }); },
    konservasi(z) { const [x, zz] = z.pos; hut(WORLD, x, zz, 3.2, 2.0, 1.4, 0xf3ecdd, 0xc8643e, 0, WIN); for (let i = 0; i < 3; i++) { const c = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1.1, 1.2)), new THREE.LineBasicMaterial({ color: 0x2f4a3c, transparent: true, opacity: 0.5 })); c.position.set(x - 1.3 + i * 1.3, GROUND + 0.55, zz - 2); scene.add(c); } },
    nursery(z) { hut(WORLD, z.pos[0], z.pos[1], 2.4, 1.8, 1.3, 0xf3ecdd, 0xc8643e, 0, WIN); },
    karantina(z) { hut(WORLD, z.pos[0], z.pos[1], 2.4, 1.8, 1.3, 0xe9e4da, 0x7f8a86, 0, WIN); fenceRect(WORLD, z.pos[0], z.pos[1] - 2.2, 3, 1.8, 0x7f8a86); },
    direksi(z) { const [x, zz] = z.pos; WORLD.box(0xf4eee2, x, GROUND + 1.0, zz, 4, 2, 2.6); WORLD.add(GEO.cone4, 0xc8643e, x, GROUND + 2.6, zz, 0, Math.PI / 4, 0, 3.4, 1.2, 2.4); WIN.add(GEO.box, 0, x, GROUND + 1.1, zz, 0, 0, 0, 4.03, 0.5, 2.0); WORLD.box(0xf4eee2, x, GROUND + 0.8, zz + 1.6, 1.2, 1.6, 0.8); },
    sekretariat(z) { const [x, zz] = z.pos; WORLD.box(0xf4eee2, x, GROUND + 1.0, zz, 3.6, 2, 2.4); WORLD.add(GEO.cone4, 0xc8643e, x, GROUND + 2.5, zz, 0, Math.PI / 4, 0, 3.1, 1.1, 2.2); WIN.add(GEO.box, 0, x, GROUND + 1.1, zz, 0, 0, 0, 3.63, 0.5, 1.8); },
    masjid(z) { const [x, zz] = z.pos; const k = WORLD; k.box(0xf6f1e4, x, GROUND + 0.9, zz, 3.4, 1.8, 3.4); k.box(0xe8dcc0, x, GROUND + 1.85, zz, 3.6, 0.15, 3.6); k.add(GEO.hemi, 0x2f9e6e, x, GROUND + 1.9, zz, 0, 0, 0, 1.3, 1.3, 1.3); k.cyl(0xe9b949, x, GROUND + 3.3, zz, 0.04, 0.4, 5); k.ball(0xe9b949, x, GROUND + 3.55, zz, 0.08);
      k.cyl(0xf6f1e4, x + 2.1, GROUND + 2.2, zz - 1.4, 0.3, 4.4, 8); k.add(GEO.hemi, 0x2f9e6e, x + 2.1, GROUND + 4.4, zz - 1.4, 0, 0, 0, 0.36, 0.5, 0.36); k.box(0xe8dcc0, x + 2.1, GROUND + 3.4, zz - 1.4, 0.75, 0.12, 0.75); WIN.add(GEO.box, 0, x, GROUND + 0.95, zz, 0, 0, 0, 3.43, 0.6, 1.4); },
    aquanoctudio(z) { const [x, zz] = z.pos; const k = WORLD; k.box(0xeef3f4, x, GROUND + 1.3, zz, 7.5, 2.6, 4.6); NEON.add(GEO.box, 0, x, GROUND + 1.2, zz - 2.31, 0, 0, 0, 7.2, 0.9, 0.05);
      const roof = new THREE.CylinderGeometry(2.45, 2.45, 7.8, 14, 1, false, 0, Math.PI); roof.rotateZ(Math.PI / 2); k.add(roof, 0x2b8ba3, x, GROUND + 2.6, zz, 0, 0, 0, 1, 0.5, 1);
      // maskot ikan di atap: tegak di atas tiang, bergoyang pelan (tidak berputar menembus atap)
      const roofTop = GROUND + 2.6 + 2.45 * 0.5; k.cyl(0x2f4a3c, x, roofTop + 0.3, zz, 0.08, 0.7, 6); k.cyl(0x2f4a3c, x, roofTop + 0.03, zz, 0.32, 0.08, 8);
      const fish = ANIMAL.ikan({ len: 2.6, h: 0.46, w: 0.32, color: 0x4fb3d9, belly: 0xd9f3fb, fin: 0x2f8fb8, tailColor: 0x2f8fb8, dorsal: 0.14, dorsalH: 0.55, lift: 0 }); const fy = roofTop + 0.62 + 0.46;
      fish.position.set(x, fy, zz); fish.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(fish);
      dyn.push(t => { fish.rotation.y = Math.sin(t * 0.5) * 0.35; fish.position.y = fy + Math.sin(t * 1.3) * 0.06; fish.userData.tail.rotation.y = Math.sin(t * 2.6) * 0.3; });
      // kolam arapaima di halaman depan (dulu menimpa jalan setapak & dinding gedung sehingga airnya tampak "bocor")
      const px = x + 1.8, pz = zz - 4.0; pond(px, pz, 1.3, 0.75);
      for (let i = 0; i < 2; i++) { const f = ANIMAL.ikan({ len: 1, h: 0.2, w: 0.15, color: 0x56604a, belly: 0x9a9a80, fin: 0x454c3c, tailColor: 0xb4402e, round: true, dorsalX: -0.4, dorsal: 0.1, dorsalH: 0.6 }); f.scale.setScalar(0.62); scene.add(f);
        dyn.push(t => { const a = t * 0.45 + i * Math.PI; f.position.set(px + Math.cos(a) * 0.75, GROUND + 0.03, pz + Math.sin(a) * 0.36); f.rotation.y = -a - Math.PI / 2; f.userData.tail.rotation.y = Math.sin(t * 4 + i) * 0.35; }); } },
    kidszoo(z) { const [x, zz] = z.pos; disc(WORLD, 0x9fd06f, x, zz, z.r); fenceRing(WORLD, x, zz, z.r, 0xf3f0e8, 0.5);
      const k = WORLD; k.box(0xd2443a, x + 1.8, GROUND + 0.9, zz - 1.8, 2.4, 1.8, 1.8); const rf = new THREE.CylinderGeometry(1.3, 1.3, 2.6, 3, 1); rf.rotateX(-Math.PI / 2); rf.rotateY(Math.PI / 2); k.add(rf, 0x8a2b2b, x + 1.8, GROUND + 2.2, zz - 1.8, 0, 0, 0, 1, 0.7, 1); k.box(0xf3f0e8, x + 1.8, GROUND + 0.7, zz - 0.88, 0.9, 1.2, 0.05);
      pond(x - 2, zz + 1.6, 1.2, 0.8); for (let i = 0; i < 4; i++) { const f = new Kit(); f.ball(pick([0xf28a2a, 0xffffff, 0xe94e3b]), 0, 0, 0, 0.22, 0.07, 0.08); const fm = f.mesh(false); scene.add(fm); dyn.push(t => { const a = t * (0.6 + i * 0.1) + i * 1.6; fm.position.set(x - 2 + Math.cos(a) * 0.7, GROUND + 0.02, zz + 1.6 + Math.sin(a) * 0.45); fm.rotation.y = -a - Math.PI / 2; }); }
      spawn('kelinci', 'kidszoo', { c: [x - 1, zz - 1], r: 1.6 }, 5, { speed: 0.3, scale: 1.3 }); spawn('domba', 'kidszoo', { c: [x + 0.5, zz + 1], r: 1.6 }, 3, { speed: 0.2, scale: 1.2 }); },
    jamur(z) { const [x, zz] = z.pos; const caps = [[-1.4, -0.8, 1.5, 0xe2453a], [1.4, -1.2, 1.2, 0xf08a2a], [0.2, 1.3, 1.0, 0xd8374e]];
      for (const [dx, dz, s, col] of caps) { const k = WORLD; k.cyl(0xf6ecd6, x + dx, GROUND + s * 0.9, zz + dz, 0.55 * s, 1.8 * s, 8, 0, 0.45 * s); k.add(GEO.hemi, col, x + dx, GROUND + 1.75 * s, zz + dz, 0, 0, 0, 1.25 * s, 0.85 * s, 1.25 * s); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + dx; k.ball(0xfff6e6, x + dx + Math.cos(a) * 0.8 * s, GROUND + 2.15 * s, zz + dz + Math.sin(a) * 0.8 * s, 0.16 * s, 0.08 * s, 0.16 * s); } WIN.add(GEO.box, 0, x + dx, GROUND + 0.9 * s, zz + dz + 0.5 * s, 0, 0, 0, 0.3 * s, 0.3 * s, 0.05); WORLD.box(0x8a5a32, x + dx, GROUND + 0.35 * s, zz + dz + 0.5 * s, 0.32 * s, 0.7 * s, 0.05); }
      WORLD.box(0xb07a4a, x - 1.4, GROUND + 1.6, zz + 1.0, 0.1, 0.06, 2.2); WORLD.box(0xc49a60, x - 1.4, GROUND + 0.18, zz + 1.6, 2.0, 0.36, 1.4); },
    rainbow(z) { const [x, zz] = z.pos; const cols = [0xe94e3b, 0xf28a2a, 0xf2cf2b, 0x5bbf4a, 0x3b8fd6, 0x7a5ad6]; cols.forEach((c, i) => { const r = 2.6 - i * 0.24; WORLD.add(GEO.halfTorus, c, x, GROUND, zz, 0, 0.4, 0, r, r, 1.1); });
      WORLD.box(0xf3f0e8, x + 2.2, GROUND + 1.2, zz + 1.6, 1.0, 2.4, 1.0); WORLD.cone(0xe94e3b, x + 2.2, GROUND + 2.9, zz + 1.6, 0.85, 1.0, 4, Math.PI / 4); for (let i = 0; i < 2; i++) { WORLD.box(0x3b8fd6, x - 2 + i * 0.9, GROUND + 0.9, zz + 2.2, 0.08, 1.8, 0.08); } WORLD.box(0x3b8fd6, x - 1.55, GROUND + 1.8, zz + 2.2, 1.0, 0.08, 0.08); },
    giz(z) { const [x, zz] = z.pos; WORLD.box(0x2a2340, x, GROUND + 1.1, zz, 4.4, 2.2, 3.6); NEON.add(GEO.box, 0, x, GROUND + 2.25, zz, 0, 0, 0, 4.5, 0.1, 3.7); NEON.add(GEO.box, 0, x, GROUND + 0.9, zz + 1.81, 0, 0, 0, 3.2, 0.12, 0.05);
      const holo = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0x7ef5ff, transparent: true, opacity: 0.45, wireframe: true })); holo.position.set(x, GROUND + 3.6, zz); scene.add(holo);
      const gir = ANIMAL.jerapah(); gir.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0x8af7ff, transparent: true, opacity: 0.55, wireframe: true }); }); gir.scale.setScalar(0.75); gir.position.set(x, GROUND + 2.3, zz); scene.add(gir);
      dyn.push(t => { holo.rotation.y = t * 0.8; holo.rotation.x = t * 0.3; gir.rotation.y = -t * 0.5; holo.material.opacity = 0.3 + 0.2 * Math.sin(t * 3); }); },
    plaza(z) { const [x, zz] = z.pos; WORLD.add(GEO.cyl20, 0xe9ddbe, x, GROUND + 0.06, zz, 0, 0, 0, 3.6, 0.06, 3.6); WORLD.add(GEO.cyl20, 0xd6c49a, x, GROUND + 0.075, zz, 0, 0, 0, 2.5, 0.06, 2.5); WORLD.add(GEO.cyl20, 0xe9ddbe, x, GROUND + 0.09, zz, 0, 0, 0, 2.2, 0.06, 2.2);
      WORLD.cyl(0xcfc6b5, x, GROUND + 0.28, zz, 1.25, 0.4, 12); const fw = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20).rotateX(-Math.PI / 2), makeWater([x, zz], [1.05, 1.05])); fw.position.set(x, GROUND + 0.5, zz); fw.renderOrder = 2; scene.add(fw); WORLD.cyl(0xcfc6b5, x, GROUND + 0.8, zz, 0.15, 1.0, 8); WORLD.cyl(0xcfc6b5, x, GROUND + 1.3, zz, 0.5, 0.12, 12);
      const spray = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: 0.45, depthWrite: false })); spray.position.set(x, GROUND + 1.8, zz); spray.rotation.x = Math.PI; scene.add(spray); dyn.push(t => { spray.scale.y = 0.8 + Math.sin(t * 6) * 0.1; });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; bench(x + Math.cos(a) * 3.1, zz + Math.sin(a) * 3.1, -a + Math.PI / 2); } },
    kolam(z) { const [x, zz] = z.pos; WORLD.box(0xe9eef0, x, GROUND + 0.05, zz, 5.2, 0.1, 3.8); const pm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8).rotateX(-Math.PI / 2), makeWater([x, zz], [2.1, 1.4], { deep: 0x37b6e0, shallow: 0x9fe8ff })); pm.position.set(x, GROUND + 0.13, zz); pm.renderOrder = 2; scene.add(pm);
      for (const [dx, c] of [[-2.2, 0xe94e3b], [2.2, 0xf2cf2b]]) { WORLD.cyl(0xf3f0e8, x + dx, GROUND + 0.6, zz + 1.7, 0.04, 1.2, 5); WORLD.cone(c, x + dx, GROUND + 1.25, zz + 1.7, 0.8, 0.35, 8); } },
  };
  function bench(x, z, ry) { WORLD.add(GEO.box, 0x9a6b42, x, GROUND + 0.3, z, 0, ry, 0, 1.0, 0.08, 0.35); WORLD.add(GEO.box, 0x9a6b42, x, GROUND + 0.5, z - Math.cos(ry) * 0.15, 0, ry, 0, 1.0, 0.3, 0.06); WORLD.add(GEO.box, 0x444, x, GROUND + 0.15, z, 0, ry, 0, 0.9, 0.3, 0.3); }
  function car(k, x, z, ry, col) { k.add(GEO.box, col, x, 0.32, z, 0, ry, 0, 1.6, 0.45, 0.8); k.add(GEO.box, 0x2a3d4a, x, 0.68, z, 0, ry, 0, 0.9, 0.32, 0.72); }
  function birdMesh(col) { const g = new THREE.Group(); const k = new Kit(); k.ball(col, 0, 0, 0, 0.16, 0.08, 0.08); k.add(GEO.cone4, 0xe2b33c, 0.18, 0, 0, 0, 0, -Math.PI / 2, 0.03, 0.08, 0.03); g.add(k.mesh(false)); const wk = new Kit(); wk.box(col, 0, 0, 0.16, 0.12, 0.02, 0.3); const wl = new THREE.Group(); wl.add(wk.mesh(false)); const wr = new THREE.Group(); const wr0 = wk.mesh(false); wr0.position.z = -0.32; wr.add(wr0); g.add(wl, wr); g.userData = { wl, wr }; return g; }
  function swanBoat(i) { const k = new Kit(); const c = [0xf6f4ee, 0xf28aa0, 0xf2cf2b, 0x6fc0e8][i % 4]; k.add(GEO.box, c, 0, 0.15, 0, 0, 0, 0, 1.4, 0.35, 0.8); k.add(GEO.cyl5, c, 0.55, 0.65, 0, 0, 0, -0.3, 0.09, 0.8, 0.09); k.ball(c, 0.68, 1.05, 0, 0.16); k.add(GEO.cone4, 0xf0a43a, 0.86, 1.03, 0, 0, 0, -Math.PI / 2, 0.05, 0.16, 0.05); k.box(0x2b8ba3, -0.15, 0.55, 0, 0.7, 0.06, 0.82); k.cyl(0xf3f0e8, -0.15, 0.42, 0.33, 0.03, 0.3, 5); k.cyl(0xf3f0e8, -0.15, 0.42, -0.33, 0.03, 0.3, 5); k.ball(0xf0c9a0, -0.15, 0.5, 0.15, 0.1); k.ball(0x3a2a1a, -0.15, 0.5, -0.15, 0.1); return k.mesh(); }

  for (const z of DATA.zones) { if (B[z.id]) B[z.id](z); const hit = new THREE.Mesh(new THREE.CylinderGeometry(z.rect ? Math.max(...z.rect) * 0.55 : Math.max(z.r, 2), z.rect ? Math.max(...z.rect) * 0.55 : Math.max(z.r, 2), 3, 10), new THREE.MeshBasicMaterial()); hit.position.set(z.pos[0], GROUND + 1.5, z.pos[1]); hit.visible = false; hit.userData.zone = z.id; hitTargets.push(hit); scene.add(hit); }

  // facility props (toilets, kiosks, etc.)
  const POI_STYLE = { toilet: [0x2b8ba3, 0xf2f6f7], ibadah: [0x2f9e6e, 0xf6f1e4], kuliner: [0xe0662f, 0xfff3df], info: [0xd64545, 0xf6f1e4], p3k: [0xd64545, 0xffffff], laktasi: [0xe05a87, 0xffffff], souvenir: [0xe9b949, 0xf6f1e4], kursiroda: [0x2b8ba3, 0xf6f1e4], loket: [0x2e7b55, 0xf2eadb] };
  for (const p of DATA.pois) { const st = POI_STYLE[p.type]; if (!st) continue; const [x, z] = p.pos; if (p.type === 'kuliner') { WORLD.box(st[1], x, GROUND + 0.45, z, 1.3, 0.9, 1.0); for (let i = 0; i < 4; i++) WORLD.add(GEO.box, i % 2 ? 0xe0662f : 0xfff3df, x - 0.49 + i * 0.33, GROUND + 1.05, z + 0.62, -0.5, 0, 0, 0.33, 0.06, 0.6); WORLD.cyl(0xf3f0e8, x + 1.2, GROUND + 0.55, z + 0.6, 0.03, 1.1, 5); WORLD.cone(pick([0xe94e3b, 0xf2cf2b, 0x3b8fd6]), x + 1.2, GROUND + 1.15, z + 0.6, 0.6, 0.25, 8); WIN.add(GEO.box, 0, x, GROUND + 0.6, z + 0.51, 0, 0, 0, 1.0, 0.3, 0.02); } else if (p.type !== 'loket') hut(WORLD, x, z, 1.2, 1.0, 0.9, st[1], st[0], 0, WIN); }
  // photo spot: gorilla statue
  { const [x, z] = DATA.pois.find(p => p.id === 'foto-gorila').pos; const k = new Kit(); k.cyl(0xcfc6b5, 0, 0.25, 0, 0.6, 0.5, 8); k.ball(0x3a3a3c, 0, 1.0, 0, 0.45, 0.5, 0.38, GEO.ico); k.ball(0x3a3a3c, 0.15, 1.55, 0, 0.25, 0.25, 0.25, GEO.ico1); k.box(0x55555a, 0.36, 1.5, 0, 0.08, 0.18, 0.26); for (const s of [1, -1]) k.add(GEO.cyl5, 0x3a3a3c, 0.25, 0.8, 0.42 * s, 0.3 * s, 0, 0.3, 0.12, 0.8, 0.12); const m = k.mesh(); m.position.set(x, GROUND, z); m.rotation.y = 0.6; scene.add(m); }
  // QR signboards
  const qrMeshes = [];
  DATA.qr.forEach((q, i) => { const [x, z] = q.pos; WORLD.cyl(0x2f4a3c, x, GROUND + 0.7, z, 0.06, 1.4, 5); WORLD.box(0x2e7b55, x, GROUND + 1.55, z, 1.1, 0.95, 0.1); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshBasicMaterial({ map: qrTexture(i + 3), toneMapped: false })); pl.position.set(x, GROUND + 1.55, z + 0.056); scene.add(pl); qrMeshes.push(pl); });

  // ---------------- merge static ----------------
  const worldMesh = WORLD.mesh(); worldMesh.castShadow = true; scene.add(worldMesh);
  const winMesh = WIN.mesh(WINMAT, false); scene.add(winMesh);
  const neonMesh = NEON.mesh(NEONMAT, false); scene.add(neonMesh);

  // ---------------- people (instanced) ----------------
  const PEOPLE = 46; const adj = {}; for (const e of EDGES) { (adj[e.a] = adj[e.a] || []).push(e.b); (adj[e.b] = adj[e.b] || []).push(e.a); }
  const pBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.15, 0.42, 6).translate(0, 0.21, 0), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.8 }), PEOPLE);
  const pHead = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.8 }), PEOPLE);
  pBody.castShadow = pHead.castShadow = true; scene.add(pBody, pHead);
  const shirt = [0xe94e3b, 0x3b8fd6, 0xf2cf2b, 0x5bbf4a, 0xf3f0e8, 0xe05a87, 0x2b2b2b, 0xf28a2a, 0x7a5ad6, 0x2e7b55];
  const skin = [0xe2b48c, 0xc68d60, 0xa86e45, 0xf0caa2];
  const nodeIds = Object.keys(NODES).filter(n => n !== 'PL');
  const people = []; const col = new THREE.Color();
  for (let i = 0; i < PEOPLE; i++) { const a = pick(nodeIds); const b = pick(adj[a]); people.push({ a, b, t: RAND(), sp: rr(0.45, 0.85), off: rr(-0.55, 0.55), s: RAND() > 0.8 ? 0.7 : 1 }); pBody.setColorAt(i, col.set(pick(shirt))); pHead.setColorAt(i, col.set(pick(skin))); }
  pBody.instanceColor.needsUpdate = pHead.instanceColor.needsUpdate = true;
  function updatePeople(dt, t) {
    people.forEach((p, i) => {
      const A = NODES[p.a], Bn = NODES[p.b]; const L = Math.hypot(Bn[0] - A[0], Bn[1] - A[1]) || 1; p.t += p.sp * dt / L;
      if (p.t >= 1) { const nxt = adj[p.b].filter(n => n !== p.a && !closedEdge(p.b, n)); p.a = p.b; p.b = nxt.length ? pick(nxt) : p.a === p.b ? pick(adj[p.b]) : (adj[p.b].find(n => n === p.a) || pick(adj[p.b])); if (p.b === p.a) p.b = pick(adj[p.a]); p.t = 0; }
      const A2 = NODES[p.a], B2 = NODES[p.b]; const dx = B2[0] - A2[0], dz = B2[1] - A2[1], LL = Math.hypot(dx, dz) || 1; const nx = -dz / LL, nz = dx / LL;
      const x = A2[0] + dx * p.t + nx * p.off, z = A2[1] + dz * p.t + nz * p.off, bob = Math.abs(Math.sin(t * 9 + i)) * 0.04;
      _m.compose(_v.set(x, GROUND + 0.07 + bob, z), _q.identity(), _s.setScalar(p.s)); pBody.setMatrixAt(i, _m);
      _m.compose(_v.set(x, GROUND + 0.07 + bob + 0.52 * p.s, z), _q.identity(), _s.setScalar(p.s)); pHead.setMatrixAt(i, _m);
    });
    pBody.instanceMatrix.needsUpdate = pHead.instanceMatrix.needsUpdate = true;
  }

  // ---------------- traffic ----------------
  const vehicles = [];
  function addVehicle(road, rev, offset, kind, t0) {
    const pts = rev ? [...road.pts].reverse() : road.pts; const segs = []; let total = 0; for (let i = 0; i < pts.length - 1; i++) { const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push([pts[i], pts[i + 1], L]); total += L; }
    const k = new Kit(); if (kind === 'bus') { k.box(0xd8322f, 0, 0.75, 0, 4.2, 1.2, 1.2); k.box(0x203040, 0, 0.95, 0, 4.0, 0.42, 1.22); k.box(0xf3f0e8, 0, 0.4, 0, 4.22, 0.15, 1.22); for (const x of [-1.4, 1.4]) for (const s of [-0.62, 0.62]) k.add(GEO.cyl8, 0x222, x, 0.22, s, Math.PI / 2, 0, 0, 0.22, 0.12, 0.22); } else { const c = pick([0xd94a3a, 0x3b6fc6, 0xf1efe8, 0x2b2b2b, 0xe9b949, 0x9aa3ab, 0x2e7b55]); k.box(c, 0, 0.33, 0, 1.6, 0.45, 0.8); k.box(0x2a3d4a, -0.05, 0.68, 0, 0.9, 0.32, 0.72); }
    const m = k.mesh(); scene.add(m); vehicles.push({ m, segs, total, d: t0 * total, sp: kind === 'bus' ? 3.2 : rr(4, 6.5), off: offset });
  }
  W.roads.forEach((r, i) => { const n = r.name === 'Jl. Raya Darmo' ? 4 : 2; for (let k = 0; k < n; k++) { addVehicle(r, false, r.w * 0.22, i === 2 && k === 0 ? 'bus' : 'car', k / n); addVehicle(r, true, r.w * 0.22, i === 2 && k === 1 ? 'bus' : 'car', (k + 0.5) / n); } });
  function updateVehicles(dt) { for (const v of vehicles) { v.d = (v.d + v.sp * dt) % v.total; let d = v.d; for (const [a, b, L] of v.segs) { if (d <= L) { const t = d / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; v.m.position.set(a[0] + dx * d + dz * v.off, 0.06, a[1] + dz * d - dx * v.off); v.m.rotation.y = -Math.atan2(dz, dx); break; } d -= L; } } }

  // ---------------- clouds ----------------
  const clouds = [];
  for (let i = 0; i < 8; i++) { const k = new Kit(); const n = 4 + Math.floor(RAND() * 3); for (let j = 0; j < n; j++) k.ball(0xffffff, j * 1.6 - n * 0.8, rr(-0.3, 0.6), rr(-0.8, 0.8), rr(1.3, 2.2), rr(1.0, 1.6), rr(1.2, 1.8)); const m = k.mesh(); m.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); m.castShadow = true; m.receiveShadow = false; m.scale.setScalar(rr(1.4, 2.2)); m.position.set(rr(-90, 90), rr(30, 38), rr(-50, 50)); scene.add(m); clouds.push({ m, sp: rr(0.8, 1.6) }); }

  // ---------------- night extras ----------------
  const lampGlow = glowPoints(lampPos, 0xffc76a, 4.2, 0); scene.add(lampGlow);
  const ffPos = []; for (let i = 0; i < 160; i++) { const t = pick(trees); ffPos.push(t.p[0] + rr(-1.5, 1.5), GROUND + rr(0.6, 3), t.p[1] + rr(-1.5, 1.5)); }
  const fireflies = glowPoints(ffPos, 0xd6ff7a, 1.0, 0); scene.add(fireflies); const ffBase = ffPos.slice();
  const stPos = []; for (let i = 0; i < 500; i++) { const a = rr(0, TAU), e = rr(0.12, 1.4), R = 380; stPos.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R * 0.8 + 30, Math.sin(a) * Math.cos(e) * R); }
  const stars = glowPoints(stPos, 0xffffff, 3.2, 0); stars.material.sizeAttenuation = false; stars.material.size = 2.2; scene.add(stars);
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(9, 2), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0, fog: false })); moon.position.set(-160, 170, -260); scene.add(moon);

  // ---------------- selection, user marker, closed signs ----------------
  const selRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.25, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb627, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
  selRing.visible = false; selRing.renderOrder = 6; scene.add(selRing);
  const selFill = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }));
  selFill.visible = false; selFill.renderOrder = 6; scene.add(selFill);
  const user = new THREE.Group(); { const disc0 = new THREE.Mesh(new THREE.CircleGeometry(0.75, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1f7aec, toneMapped: false })); const rim = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); const pulse = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1f7aec, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })); disc0.position.y = rim.position.y = 0.02; pulse.position.y = 0.03; user.add(disc0, rim, pulse); user.userData.pulse = pulse; user.renderOrder = 7; user.visible = false; scene.add(user); }
  const closedSigns = {};
  function barrier(x, z, ry) { const k = new Kit(); for (let i = 0; i < 4; i++) k.box(i % 2 ? 0xffffff : 0xe23b3b, -0.75 + i * 0.5, 0.75, 0, 0.5, 0.22, 0.08); k.box(0x333, -0.8, 0.4, 0, 0.08, 0.8, 0.08); k.box(0x333, 0.8, 0.4, 0, 0.08, 0.8, 0.08); const m = k.mesh(); m.position.set(x, GROUND, z); m.rotation.y = ry; m.scale.setScalar(1.25); return m; }
  const closedEdges = new Set();
  function closedEdge(a, b) { return EDGES.some(e => e.f.id && closedEdges.has(e.f.id) && ((e.a === a && e.b === b) || (e.a === b && e.b === a))); }

  // ---------------- route ----------------
  let routeObj = null; const routeU = { uTime: { value: 0 } };
  const routeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: routeU.uTime, uLen: { value: 10 }, uA: { value: new THREE.Color(0xff6a2b) }, uB: { value: new THREE.Color(0xfff1b8) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime,uLen; uniform vec3 uA,uB; varying vec2 vUv; void main(){ float d = fract(vUv.x*uLen/1.6 - uTime*1.4); float s = smoothstep(.0,.08,d)*smoothstep(.55,.45,d); vec3 c = mix(uA, uB, s*.4); gl_FragColor = vec4(c, 1.); }` });
  const routeUnder = new THREE.MeshBasicMaterial({ color: 0x8a2d0e, transparent: true, opacity: 0.35, depthWrite: false });
  function chaikin(pts, it = 2) { for (let k = 0; k < it; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; } return pts; }
  // Panah arah (chevron) di atas jalur merah + jalur digeser sedikit ke KIRI arah jalan (pejalan kaki di Indonesia jalan di kiri),
  // jadi bagian rute yang pergi-pulang di jalan yang sama tampil sebagai dua garis sejajar dengan panah berlawanan, tidak menumpuk.
  const ARROW_GEO = (() => { const s = new THREE.Shape(); s.moveTo(0.42, 0); s.lineTo(-0.08, 0.44); s.lineTo(-0.34, 0.44); s.lineTo(0.12, 0); s.lineTo(-0.34, -0.44); s.lineTo(-0.08, -0.44); s.closePath(); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; })();
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }); // transparent → digambar SETELAH tabung rute
  const arrowEdge = new THREE.MeshBasicMaterial({ color: 0x6e1a04, toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const ROUTE_LANE = 0.38, ARROW_STEP = 3.2;
  function offsetPath(pts, o) { return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; return [p[0] + dz * o, p[1] - dx * o]; }); }
  function layoutArrows(k) {
    const ud = routeObj && routeObj.userData; if (!ud || !ud.arrows) return; ud.ak = k;
    ud.arrows.forEach((a, i) => { _m.compose(_v.set(a.x, a.y + 0.012, a.z), _q.setFromEuler(_e.set(0, a.ang, 0)), _s.set(0.6 * k, 1, 0.6 * k)); ud.aIn.setMatrixAt(i, _m); _m.compose(_v.set(a.x, a.y, a.z), _q.setFromEuler(_e.set(0, a.ang, 0)), _s.set(0.84 * k, 1, 0.84 * k)); ud.aOut.setMatrixAt(i, _m); });
    ud.aIn.instanceMatrix.needsUpdate = ud.aOut.instanceMatrix.needsUpdate = true;
  }
  function setRoute(pts) {
    clearRoute(); if (!pts || pts.length < 2) return;
    const clean = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05);
    const sm = offsetPath(chaikin(clean, 3), ROUTE_LANE).map(p => new THREE.Vector3(p[0], GROUND + 0.32, p[1]));
    const curve = new THREE.CatmullRomCurve3(sm, false, 'centripetal'); const len = curve.getLength();
    const g = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(900, Math.ceil(len * 5)), 0.26, 6, false), routeMat); routeMat.uniforms.uLen.value = len; tube.renderOrder = 8;
    const under = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(900, Math.ceil(len * 3)), 0.5, 6, false), routeUnder); under.scale.y = 0.2; under.position.y = 0.2; under.renderOrder = 7;
    const dest = new THREE.Group(); const dk = new Kit(); dk.cyl(0xff6a2b, 0, 1.0, 0, 0.07, 2.0, 6); dk.add(GEO.box, 0xff6a2b, 0.42, 1.75, 0, 0, 0, 0, 0.8, 0.5, 0.05); dk.ball(0xffffff, 0, 2.05, 0, 0.12); dest.add(dk.mesh()); const e = sm[sm.length - 1]; dest.position.set(e.x, GROUND, e.z);
    const walker = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); const wglow = glowPoints([0, 0, 0], 0xffa64d, 3.5, 0.9); walker.add(wglow);
    g.add(under, tube, dest, walker); g.userData = { curve, walker, len, dest };
    const n = Math.max(0, Math.floor((len - 3.4) / ARROW_STEP)); const arrows = [];
    for (let i = 0; i < n; i++) { const u = Math.min(0.995, (1.6 + (i + 0.5) * ARROW_STEP) / len); const p = curve.getPointAt(u), tg = curve.getTangentAt(u); arrows.push({ x: p.x, y: p.y + 0.3, z: p.z, ang: Math.atan2(-tg.z, tg.x) }); }
    if (arrows.length) { const aOut = new THREE.InstancedMesh(ARROW_GEO, arrowEdge, arrows.length), aIn = new THREE.InstancedMesh(ARROW_GEO, arrowMat, arrows.length); aOut.renderOrder = 9; aIn.renderOrder = 10; aOut.frustumCulled = aIn.frustumCulled = false; g.add(aOut, aIn); Object.assign(g.userData, { arrows, aIn, aOut, ak: 0 }); }
    scene.add(g); routeObj = g; layoutArrows(1); return { len };
  }
  function clearRoute() { if (routeObj) { scene.remove(routeObj); routeObj.traverse(o => { if (o.geometry && o.geometry !== ARROW_GEO) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); routeObj = null; } }

  // ---------------- animation of animals ----------------
  function updateAnimals(dt, t) {
    for (const a of animals) {
      const ud = a.o.userData; const p = a.o.position;
      let moving = false;
      if (!a.static) {
        if (a.wait > 0) a.wait -= dt; else {
          const dx = a.target[0] - p.x, dz = a.target[1] - p.z, d = Math.hypot(dx, dz);
          if (d < 0.15) { a.target = randomIn(a.area); a.wait = rr(1, 5); }
          else { const want = Math.atan2(-dz, dx); let diff = want - a.o.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); a.o.rotation.y += diff * Math.min(1, dt * 3); if (Math.abs(diff) < 0.8) { const st = Math.min(d, a.speed * dt); p.x += Math.cos(a.o.rotation.y) * st; p.z -= Math.sin(a.o.rotation.y) * st; moving = true; } }
        }
      }
      const ph = t * (moving ? 7 : 1.5) + a.phase;
      if (ud.legs) { ud.legs.forEach((l, i) => { l.rotation.z = moving ? Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 : 0; }); ud.body.position.y = ud.baseY + (moving ? Math.abs(Math.sin(ph)) * 0.03 : Math.sin(ph * 0.5) * 0.01); }
      if (ud.neck) ud.neck.rotation.z = Math.sin(t * 0.8 + a.phase) * 0.12 + (moving ? 0 : Math.sin(t * 0.3 + a.phase) * 0.15);
      if (ud.tail) ud.tail.rotation.y = Math.sin(t * 3 + a.phase) * 0.35;
      if (ud.crawl) { ud.body.rotation.y = moving ? Math.sin(ph * 0.7) * 0.12 : 0; if (ud.tongue) ud.tongue.visible = ((t + a.phase) % 4) < 0.35; }
      if (ud.hop) ud.body.position.y = Math.max(0, Math.sin(t * (moving ? 9 : 2) + a.phase)) * (moving ? 0.12 : 0.03);
      if (ud.bob) ud.body.rotation.z = Math.sin(t * 1.2 + a.phase) * 0.06;
      if (ud.sway) ud.body.rotation.z = Math.sin(t * 0.9 + a.phase) * 0.08;
      if (a.type === 'kudanil') p.y = a.y + Math.sin(t * 0.6 + a.phase) * 0.12;
    }
  }

  // ---------------- pins projection ----------------
  const pins = new Map(); // key -> {pos: Vector3, el}
  const W2 = { w: 1, h: 1 };
  function addPin(key, pos, el) { pins.set(key, { pos: new THREE.Vector3(pos[0], pos[1], pos[2]), el }); }
  function removePin(key) { pins.delete(key); }
  const projV = new THREE.Vector3();
  function projectPins() {
    const dist = camera.position.distanceTo(controls.target);
    for (const [, p] of pins) {
      if (p.el.hidden) continue;
      projV.copy(p.pos).project(camera);
      const vis = projV.z < 1 && projV.x > -1.15 && projV.x < 1.15 && projV.y > -1.15 && projV.y < 1.2;
      if (!vis) { p.el.style.visibility = 'hidden'; continue; }
      p.el.style.visibility = 'visible';
      const x = (projV.x * 0.5 + 0.5) * W2.w, y = (-projV.y * 0.5 + 0.5) * W2.h;
      p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      p.el.style.zIndex = String(1000 - Math.round(projV.z * 900));
    }
    return dist;
  }

  // ---------------- camera fly ----------------
  let fly = null;
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function flyTo(target, dist, polar, azimuth, dur = 1.2) {
    const tgt = new THREE.Vector3(target[0], 0.6, target[1]);
    const off = new THREE.Vector3().subVectors(camera.position, controls.target); const sph = new THREE.Spherical().setFromVector3(off);
    if (dist !== undefined) sph.radius = dist; if (polar !== undefined) sph.phi = polar; if (azimuth !== undefined) sph.theta = azimuth;
    sph.phi = Math.min(Math.max(sph.phi, controls.minPolarAngle), controls.maxPolarAngle);
    const endPos = new THREE.Vector3().setFromSpherical(sph).add(tgt);
    fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: endPos, t1: tgt, k: 0, dur };
  }
  const _cam = new THREE.PerspectiveCamera();
  function solveShift(p, dist, polar, theta, ndcY) {
    _cam.copy(camera); let lo = -dist * 0.3, hi = dist * 1.4; const tg = new THREE.Vector3(), ps = new THREE.Vector3(), v = new THREE.Vector3(), sp = new THREE.Spherical();
    for (let i = 0; i < 24; i++) { const s = (lo + hi) / 2; tg.set(p[0] + Math.sin(theta) * s, 0.6, p[1] + Math.cos(theta) * s); ps.setFromSpherical(sp.set(dist, Math.max(polar, 0.0005), theta)).add(tg); _cam.position.copy(ps); _cam.lookAt(tg); _cam.updateMatrixWorld(); v.set(p[0], 0.6, p[1]).project(_cam); if (v.y < ndcY) lo = s; else hi = s; }
    return (lo + hi) / 2;
  }
  function flyFocus(p, dist, opts = {}) {
    const polar = mode2D ? 0.001 : (opts.polar || 0.85); const off = new THREE.Vector3().subVectors(camera.position, controls.target); const theta = mode2D ? 0 : Math.atan2(off.x, off.z);
    const s = opts.ndcY ? solveShift(p, dist, polar, theta, opts.ndcY) : 0;
    flyTo([p[0] + Math.sin(theta) * s, p[1] + Math.cos(theta) * s], dist, polar, mode2D ? 0 : undefined, opts.dur);
  }
  function flyToZone(id, opts = {}) {
    const z = ZONE[id]; if (!z) return; const r = z.rect ? Math.max(...z.rect) * 0.6 : z.r; const dist = opts.dist || Math.max(26, 18 + r * 3.4);
    flyFocus(z.pos, dist, { ndcY: opts.sheet ? (opts.ndcY || 0.4) : 0 });
  }
  function flyToPoint(p, opts = {}) { flyFocus(p, opts.dist || 30, { ndcY: opts.sheet ? (opts.ndcY || 0.4) : 0 }); }
  function overview(dur) { flyTo([2, 4], camera.aspect < 0.8 ? 168 : 128, mode2D ? 0.001 : 0.82, 0.06, dur); }
  function frameRoute(pts, opts = {}) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } const portrait = camera.aspect < 0.8; const span = Math.max((x1 - x0) * (portrait ? 1.9 : 1), (z1 - z0) * 1.25, 14); const dist = Math.max(42, span * (opts.sheet ? 1.7 : 1.35) + 14); flyFocus([(x0 + x1) / 2, (z0 + z1) / 2], Math.min(dist, 220), { ndcY: opts.sheet ? 0.36 : 0, polar: 0.78 }); }

  let mode2D = false;
  function setMode(m) { mode2D = m === '2d'; if (mode2D) { controls.minPolarAngle = 0; controls.maxPolarAngle = 0.001; controls.enableRotate = false; flyTo([controls.target.x, controls.target.z], undefined, 0.001, 0, 0.9); } else { controls.minPolarAngle = 0.15; controls.maxPolarAngle = 1.2; controls.enableRotate = true; flyTo([controls.target.x, controls.target.z], undefined, 0.85, undefined, 0.9); } }

  // ---------------- day/night ----------------
  let nightT = 0, nightTarget = 0;
  function setNight(on) { nightTarget = on ? 1 : 0; }
  const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
  function applyNight(k) {
    hemi.color.copy(DAY.hemiS).lerp(NIGHT.hemiS, k); hemi.groundColor.copy(DAY.hemiG).lerp(NIGHT.hemiG, k); hemi.intensity = DAY.hemiI + (NIGHT.hemiI - DAY.hemiI) * k;
    sun.color.copy(DAY.sun).lerp(NIGHT.sun, k); sun.intensity = DAY.sunI + (NIGHT.sunI - DAY.sunI) * k;
    sun.position.set(-48 + 120 * k, 95, 55 - 40 * k);
    scene.fog.color.copy(DAY.fog).lerp(NIGHT.fog, k); paintSky(tmpC.copy(DAY.top).lerp(NIGHT.top, k), tmpC2.copy(DAY.hor).lerp(NIGHT.hor, k));
    renderer.toneMappingExposure = DAY.exp + (NIGHT.exp - DAY.exp) * k;
    WINMAT.emissiveIntensity = k * 2.4; NEONMAT.emissiveIntensity = 0.6 + k * 3.0;
    lampGlow.material.opacity = k * 0.95; fireflies.material.opacity = k; stars.material.opacity = k * 0.9; moon.material.opacity = k;
    WATER_UNIFORMS.uNight.value = k; 
  }

  // ---------------- interaction ----------------
  const ray = new THREE.Raycaster(); const mouse = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; fly = null; cb.onInteract && cb.onInteract(); });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); const dt = performance.now() - down.t; down = null; if (moved > 7 || dt > 500) return;
    const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(hitTargets, false)[0]; if (hit) cb.onPick && cb.onPick(hit.object.userData.zone); else cb.onPickNone && cb.onPickNone();
  });

  // ---------------- resize ----------------
  function resize() { const r = container.getBoundingClientRect(); const w = Math.max(1, r.width), h = Math.max(1, r.height); W2.w = w; W2.h = h; renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.fov = w / h < 0.8 ? 38 : 30; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(container); resize();

  // ---------------- loop ----------------
  const clock = new THREE.Clock(); let frame = 0, running = true; let slow = 0, lastDist = -1; const BOUNDS = { x: [-58, 60], z: [-48, 48] };
  let paused = false;
  function loop() {
    if (!running) return; requestAnimationFrame(loop); if (paused) { clock.getDelta(); return; }
    const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05), t = clock.elapsedTime; frame++;
    if (dt > 0.034) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 90 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); resize(); slow = 0; }
    WATER_UNIFORMS.uTime.value = t; routeU.uTime.value = t;
    if (Math.abs(nightT - nightTarget) > 0.001) { nightT += Math.sign(nightTarget - nightT) * Math.min(Math.abs(nightTarget - nightT), Math.min(rawDt, 0.25) / 1.4); applyNight(nightT); }
    if (fly) { fly.k = Math.min(1, fly.k + Math.min(rawDt, 0.25) / fly.dur); const e = easeIO(fly.k); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.k >= 1) fly = null; }
    controls.target.x = Math.min(BOUNDS.x[1], Math.max(BOUNDS.x[0], controls.target.x)); controls.target.z = Math.min(BOUNDS.z[1], Math.max(BOUNDS.z[0], controls.target.z));
    controls.update();
    updateAnimals(dt, t); updatePeople(dt, t); updateVehicles(dt); for (const f of dyn) f(t, dt);
    for (const c of clouds) { c.m.position.x += c.sp * dt; if (c.m.position.x > 110) c.m.position.x = -110; }
    if (nightT > 0.01) { const fp = fireflies.geometry.attributes.position; for (let i = 0; i < fp.count; i++) { fp.setY(i, ffBase[i * 3 + 1] + Math.sin(t * 1.3 + i) * 0.3); fp.setX(i, ffBase[i * 3] + Math.sin(t * 0.7 + i * 2) * 0.4); } fp.needsUpdate = true; fireflies.material.size = 0.9 + Math.sin(t * 5) * 0.15; }
    if (selRing.visible) { const s = selRing.userData.r * (1 + Math.sin(t * 3) * 0.04); selRing.scale.set(s, 1, s); selRing.material.opacity = 0.7 + Math.sin(t * 3) * 0.25; }
    if (user.visible) { const k = (t * 0.8) % 1; user.userData.pulse.scale.setScalar(1 + k * 2.4); user.userData.pulse.material.opacity = 0.65 * (1 - k); }
    if (routeObj) { const ud = routeObj.userData; if (ud.arrows) { const ak = Math.min(2.6, Math.max(1, camera.position.distanceTo(controls.target) / 42)); if (Math.abs(ak - ud.ak) > 0.06) layoutArrows(ak); } const k = (t * 9 / ud.len) % 1; const p = ud.curve.getPointAt(k); ud.walker.position.copy(p); ud.walker.position.y += 0.15; ud.dest.rotation.y = t; }
    if (frame % 2 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    const dist = projectPins(); if (Math.abs(dist - lastDist) > 0.5) { lastDist = dist; cb.onZoom && cb.onZoom(dist); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else if (!running) { running = true; clock.getDelta(); loop(); } });
  renderer.shadowMap.needsUpdate = true; requestAnimationFrame(loop);
  setTimeout(() => cb.onReady && cb.onReady(), 50);

  return {
    addPin, removePin, flyToZone, flyToPoint, overview, frameRoute, setRoute, clearRoute, setMode, setNight,
    get mode() { return mode2D ? '2d' : '3d'; },
    select(id) { const z = ZONE[id]; if (!z) { selRing.visible = selFill.visible = false; return; } const r = (z.rect ? Math.max(...z.rect) * 0.62 : z.r) + 0.9; selRing.userData.r = r; selRing.position.set(z.pos[0], GROUND + 0.12, z.pos[1]); selFill.position.set(z.pos[0], GROUND + 0.1, z.pos[1]); selFill.scale.set(r, 1, r); selRing.visible = selFill.visible = true; },
    selectPoint(p) { if (!p) { selRing.visible = selFill.visible = false; return; } selRing.userData.r = 1.6; selRing.position.set(p[0], GROUND + 0.12, p[1]); selFill.position.set(p[0], GROUND + 0.1, p[1]); selFill.scale.set(1.6, 1, 1.6); selRing.visible = selFill.visible = true; },
    setUser(p) { if (!p) { user.visible = false; return; } user.position.set(p[0], GROUND + 0.08, p[1]); user.visible = true; },
    setZoneClosed(id, closed) { if (closedSigns[id]) { scene.remove(closedSigns[id]); delete closedSigns[id]; } if (closed) { const z = ZONE[id]; const n = NODES[z.node]; const ang = Math.atan2(z.pos[1] - n[1], z.pos[0] - n[0]); const p = [n[0] + Math.cos(ang) * 1.6, n[1] + Math.sin(ang) * 1.6]; const b = barrier(p[0], p[1], -ang + Math.PI / 2); scene.add(b); closedSigns[id] = b; } renderer.shadowMap.needsUpdate = true; },
    setEdgeClosed(edgeId, closed) { const key = 'edge:' + edgeId; if (closedSigns[key]) { closedSigns[key].forEach(b => scene.remove(b)); delete closedSigns[key]; } if (closed) { closedEdges.add(edgeId); const list = []; for (const e of EDGES) if (e.f.id === edgeId) { const a = NODES[e.a], b = NODES[e.b]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const p = [a[0] + (b[0] - a[0]) * 0.3, a[1] + (b[1] - a[1]) * 0.3]; const m = barrier(p[0], p[1], -ang + Math.PI / 2); scene.add(m); list.push(m); } closedSigns[key] = list; } else closedEdges.delete(edgeId); },
    distance() { return camera.position.distanceTo(controls.target); },
    pause(on) { paused = !!on; },
    setAutoRotate(on) { controls.autoRotate = !!on; controls.autoRotateSpeed = 0.45; },
    setInteractive(on) { controls.enabled = !!on; renderer.domElement.style.pointerEvents = on ? 'auto' : 'none'; renderer.domElement.style.touchAction = on ? 'none' : 'auto'; },
    zoom(f) { const off = new THREE.Vector3().subVectors(camera.position, controls.target); const d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * f)); flyTo([controls.target.x, controls.target.z], d, undefined, undefined, 0.35); },
    resetNorth() { flyTo([controls.target.x, controls.target.z], undefined, undefined, 0, 0.8); },
    azimuth() { const off = new THREE.Vector3().subVectors(camera.position, controls.target); return Math.atan2(off.x, off.z); },
    renderer, camera, controls,
  };
}

// ============================================================
// HERO VIEWER — model 3D satwa yang bisa diputar (di bottom sheet)
// ============================================================
function createViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x8a7a55, 1.4)); const key = new THREE.DirectionalLight(0xffefd2, 2.4); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  const ped = new Kit(); ped.cyl(0xb98a5a, 0, -0.2, 0, 1.3, 0.4, 20); ped.cyl(0x8cc063, 0, 0.02, 0, 1.27, 0.06, 20); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3; ped.ball(pick([0x6bab47, 0x5f9e43]), Math.cos(a) * 1.12, 0.08, Math.sin(a) * 1.12, rr(0.07, 0.11)); }
  const pedM = ped.mesh(); pedM.receiveShadow = true; scene.add(pedM);
  const holder = new THREE.Group(); scene.add(holder);
  let current = null, rotY = 0.6, auto = true, raf = 0, alive = true, fitInfo = null, zoom = 1, autoT = 0;
  const ZMIN = 0.75, ZMAX = 2.6;
  // Bingkai kamera dihitung dari ukuran hewan SAAT DIPUTAR (radius horizontal), plus ruang kosong di atas untuk label,
  // jadi hewan besar/tinggi (gajah, jerapah, kuda nil) tetap terlihat utuh di kartu kecil maupun layar penuh.
  function frame() {
    if (!fitInfo) return; const { top, rH } = fitInfo;
    const tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * camera.aspect;
    const bottom = -0.16, head = 0.24; // head = porsi atas bingkai untuk label & tombol
    const V = (top + 0.08 - bottom) / (1 - head - 0.04), halfW = Math.max(rH, 1.3) + 0.1;
    const d0 = Math.max((V / 2) / tanV, halfW / tanH) * 1.04, d = d0 / zoom;
    const cy0 = bottom - V * 0.04 + V / 2, mid = (top + 0.05) / 2, k = Math.min(1, (zoom - 1) / 1.2);
    const cy = zoom > 1 ? cy0 + (mid - cy0) * k : cy0;
    const pitch = 0.17; camera.position.set(0, cy + Math.sin(pitch) * d, Math.cos(pitch) * d); camera.lookAt(0, cy, 0);
  }
  function fit() { const r = canvas.getBoundingClientRect(); const w = Math.max(1, r.width), h = Math.max(1, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); frame(); }
  new ResizeObserver(fit).observe(canvas); fit();
  const setZoom = z => { zoom = Math.min(ZMAX, Math.max(ZMIN, z)); frame(); };
  // satu jari/mouse = putar; dua jari = cubit untuk zoom
  const ptrs = new Map(); let drag = null, pinch = null;
  canvas.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch { } auto = false; clearTimeout(autoT);
    if (ptrs.size === 1) drag = { x: e.clientX, r: rotY }; else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoom }; drag = null; } });
  canvas.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; setZoom(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d); } else if (drag) rotY = drag.r + (e.clientX - drag.x) * 0.012; });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { drag = null; autoT = setTimeout(() => auto = true, 2500); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // roda mouse hanya saat viewer diperbesar (atau ctrl/pinch trackpad), supaya scroll panel tetap normal
  canvas.addEventListener('wheel', e => { if (!(e.ctrlKey || canvas.closest('.big'))) return; e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  const clock = new THREE.Clock();
  let active = true;
  function loop() { if (!alive || !active) { raf = 0; return; } raf = requestAnimationFrame(loop); const dt = clock.getDelta(), t = clock.elapsedTime; if (auto) rotY += dt * 0.5; holder.rotation.y = rotY;
    if (current) { const ud = current.userData; if (ud.legs) ud.legs.forEach((l, i) => l.rotation.z = Math.sin(t * 2 + i) * 0.08); if (ud.neck) ud.neck.rotation.z = Math.sin(t * 0.9) * 0.1; if (ud.tail) ud.tail.rotation.y = Math.sin(t * (ud.swim ? 4 : 3)) * 0.3; if (ud.tongue) ud.tongue.visible = (t % 2.5) < 0.3; if (ud.hop) ud.body.position.y = Math.max(0, Math.sin(t * 3)) * 0.05; if (ud.body && ud.crawl) ud.body.rotation.y = Math.sin(t) * 0.05;
      if (ud.swim) { ud.body.position.y = Math.sin(t * 1.4) * 0.03; ud.body.rotation.y = Math.sin(t * 0.8) * 0.12; } if (ud.flip) ud.flip.forEach((f, i) => f.rotation.x = Math.sin(t * 2.2) * 0.35 * (i ? -1 : 1)); }
    renderer.render(scene, camera); }
  loop();
  return {
    show(type) {
      if (current) holder.remove(current); RAND = mulberry32(42); const make = MODEL[type] || MODEL.komodo; current = make();
      const box = new THREE.Box3().setFromObject(current); const size = box.getSize(new THREE.Vector3()); const s = 2.3 / Math.max(size.x, size.y * 1.1, size.z); current.scale.setScalar(s);
      const box2 = new THREE.Box3().setFromObject(current); const lift = current.userData.lift || 0;
      current.position.y = -box2.min.y + 0.05 + lift; current.position.x = -(box2.min.x + box2.max.x) / 2; current.position.z = -(box2.min.z + box2.max.z) / 2;
      current.traverse(o => { if (o.isMesh) o.castShadow = true; }); holder.add(current);
      const h = box2.max.y - box2.min.y; fitInfo = { top: h + 0.05 + lift, rH: Math.hypot(box2.max.x - box2.min.x, box2.max.z - box2.min.z) / 2 };
      zoom = 1; auto = true; frame();
    },
    zoomBy(f) { setZoom(zoom * f); }, resetZoom() { setZoom(1); }, get zoom() { return zoom; },
    setActive(on) { if (on && !active) { active = true; clock.getDelta(); if (!raf) loop(); } else if (!on) { active = false; } },
    dispose() { alive = false; cancelAnimationFrame(raf); renderer.dispose(); },
  };
}

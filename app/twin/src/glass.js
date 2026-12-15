// Liquid Glass for the twin. Values are the Figma file's own (screens_locked/glass.json,
// read from the locked frames 327:22, 475:8716, 509:12166, 548:16220 and the Appearance section),
// calibrated against the 3x exports (blur, lens shift, rim light and inner shading fitted on
// frame pairs that share the same map: 509:12166 vs 473:8554, 327:22 vs 327:20).
//
// Tiers:
//   lens  - Chromium: backdrop-filter: url(#lg-…): Figma's frost as a blur, then a baked
//           edge-refraction map (feDisplacementMap), plus tint, rim, light and shadow.
//   frost - other engines (Safari, Firefox): the same blur, tint, rim, light and shadow, no lens.
//           Never a url() there: WebKit drops the whole backdrop-filter chain if it sees one.
//   solid - Reduce Transparency: Figma's opaque fills, no backdrop.
// detectTier('auto') follows the OS Reduce Transparency setting; 'lens' ignores it (for the show)
// but still falls back to frost outside Chromium.
// The SVG filters must live in the same shadow root as the glass (a filter defined in the
// document is not found from inside a shadow tree).

// Figma recipes. frost = GLASS radius, refraction/depth/dispersion/light as Figma reports them.
// spec = rim light strength (light-facing edges only on gradient rims, both sides otherwise; specAll
// overrides it when the element has no gradient rim; far = the share of it a gradient rim keeps on the
// far side: Figma's chips, city tag and legend keep some, its controls and sheets none). shade = inner depth shading [dark toward the
// light, light away from it, reach as a share of depth]. lens: Figma's measured edge profile when it
// is not the default D·(1 − t/depth)^2.5 with D = refraction × depth.
const RIM_GRADIENT = [[1, 1, 1, 0.855, 0], [1, 1, 1, 0.388, 0.3], [0.573, 0.655, 0.729, 0.208, 0.58], [1, 1, 1, 0.533, 0.81], [0.6, 0.671, 0.71, 0.22, 1]];
export const RECIPES = {
  // Maps chrome: weather, Look Around, control stack
  chrome: { fill: [237, 240, 245, 0.55], rim: 'solid', rimColor: [255, 255, 255, 0.52], rimWidth: 0.75, frost: 6, refraction: 0.83, depth: 12, dispersion: 0.025, light: 0.75, lightAngle: -45, spec: 0.9, shade: [0.025, 0.08, 0.75], shadow: [0, 1.5, 4, 0, 4, 5, 0.18] },
  // the home search tray
  tray: { fill: [228, 231, 233, 0.59], rim: 'solid', rimColor: [255, 255, 255, 0.52], rimWidth: 0.75, frost: 9, refraction: 0.83, depth: 19, dispersion: 0.025, light: 0.75, lightAngle: -45, spec: 0.85, shade: [0.012, 0.05, 0.75], shadow: [0, 1.5, 4, 0, 4, 5, 0.18] },
  // Turnside surfaces: category chips, city tag, activity legend (Figma 327:22 vs 327:20: the chip
  // edge shift is 9/6.5/4.5/3.5/2.5/1.5/1 pt at t = 1.5…7.5, about 15·e^(−t/2.8))
  chip: { fill: [239, 240, 243, 0.54], rim: 'gradient', rimWidth: 1, frost: 13, refraction: 0.79, depth: 12, dispersion: 0.045, light: 0.83, lightAngle: -42, spec: 0.6, far: 0.6, shade: [0.028, 0.02, 0.75], lens: { kind: 'exp', max: 15, decay: 2.8 }, shadow: [0, 2, 6, 18, 33, 51, 0.18] },
  // Controls on sheets: search field, share/close, the place actions toolbar (no rim: light only)
  control: { fill: [232, 233, 236, 0.56], rim: 'gradient', rimWidth: 1, frost: 10, refraction: 0.67, depth: 11, dispersion: 0.04, light: 0.82, lightAngle: -42, spec: 0.6, specAll: 0.45, shade: [0.034, 0.05, 0.75], shadow: [0, 2, 6, 18, 33, 51, 0.18] },
  // The floating sheet
  sheet: { fill: [244, 244, 247, 0.75], rim: 'gradient', rimWidth: 1, frost: 29, refraction: 0.73, depth: 23, dispersion: 0.04, light: 0.86, lightAngle: -42, spec: 0.35, shade: [0.009, 0.01, 0.6], shadow: [0, 5, 18, 18, 33, 51, 0.18] },
};
// Reduce Transparency (Figma 367:2939, 368:3304): opaque white; hairlines: chrome #a9a9ad .21,
// chips and sheets #c7c7cc .16; buttons and fields on a sheet #f2f2f7.
const SOLID = { fill: [255, 255, 255, 1], onSheet: [242, 242, 247, 1], chromeRim: [169, 169, 173, 0.21], rim: [199, 199, 204, 0.16] };

const rgba = (c) => `rgba(${c[0]},${c[1]},${c[2]},${c[3]})`;
const mix = (a, b, m) => a.map((v, i) => (i < 3 ? Math.round(v + (b[i] - v) * m) : +(v + (b[i] - v) * m).toFixed(3)));
const SVGNS = 'http://www.w3.org/2000/svg';
const S = 3;   // map and light pixels per pt: crisp rims at the stage's 1.06 scale on a 2x screen
const PAD = 2; // refraction maps reach 2 pt past the shape, so no map edge pixel falls inside it

// Figma GLASS radius -> Gaussian sigma in pt (fitted: R6 -> 2.5, R13 -> 5.5, R29 -> 12)
export const sigma = (rc) => +(rc.frost / 2.4).toFixed(2);
// lens profile: largest inward shift (pt, at the rim) and its falloff f(t), t = pt from the edge
function lensOf(rc) {
  if (rc.lens && rc.lens.kind === 'exp') {
    const { max, decay } = rc.lens;
    return { max, f: (t) => (t < rc.depth ? Math.exp(-t / decay) : 0), key: `e${max}/${decay}/${rc.depth}` };
  }
  return { max: rc.refraction * rc.depth, f: (t) => (t < rc.depth ? Math.pow(1 - t / rc.depth, 2.5) : 0), key: `p${rc.depth}` };
}

export function isChromium() {
  const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  return brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand)) || (!!window.chrome && /Chrome\/\d+/.test(navigator.userAgent));
}
export function detectTier(pref) {
  if (pref === 'solid' || pref === 'frost') return pref;
  if (pref !== 'lens') {
    try { if (window.matchMedia && matchMedia('(prefers-reduced-transparency: reduce)').matches) return 'solid'; } catch (e) { /* ignore */ }
  }
  return isChromium() ? 'lens' : 'frost';
}

// rounded-rect geometry
function sdRect(px, py, w, h, r) {
  const qx = Math.abs(px - w / 2) - (w / 2 - r), qy = Math.abs(py - h / 2) - (h / 2 - r);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}
function inward(px, py, w, h, r) {
  const sx = px < w / 2 ? -1 : 1, sy = py < h / 2 ? -1 : 1;
  const qx = Math.abs(px - w / 2) - (w / 2 - r), qy = Math.abs(py - h / 2) - (h / 2 - r);
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; return [-sx * qx / l, -sy * qy / l]; }
  return qx > qy ? [-sx, 0] : [0, -sy];
}
function canvas(W, H) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; }

// Edge-refraction map. Figma pushes the backdrop inward along the edge normal (radially at the
// corners) by s(t), so the outer part of the bezel shows a mirrored copy of what lies further in;
// nothing from outside the shape ever shows inside it. Encoded as R = x, G = y, 128 = none, full
// scale = lens.max × gain (feDisplacementMap scale = 2·max). By default the map covers the shape plus
// PAD on every side (outside the shape it keeps the rim value); [x0, x1] × [y0, y1] in pt picks a tile.
const mapCache = new Map();
export function refractionMap(w, h, r, lens, x0 = -PAD, x1 = w + PAD, y0 = -PAD, y1 = h + PAD, gain = 1) {
  const key = [w, h, r, lens.key, x0, x1, y0, y1, gain].join(',');
  if (mapCache.has(key)) return mapCache.get(key);
  const W = Math.max(1, Math.round((x1 - x0) * S)), H = Math.max(1, Math.round((y1 - y0) * S));
  const cv = canvas(W, H), ctx = cv.getContext('2d', { willReadFrequently: true }); // CPU-backed: toDataURL is a plain PNG encode, no GPU readback
  const img = ctx.createImageData(W, H), d = img.data;
  for (let j = 0; j < H; j++) {
    const py = y0 + (j + 0.5) / S;
    for (let i = 0; i < W; i++) {
      const px = x0 + (i + 0.5) / S;
      const m = gain * lens.f(Math.max(0, -sdRect(px, py, w, h, r)));
      let dx = 0, dy = 0;
      if (m > 0) { const n = inward(px, py, w, h, r); dx = n[0] * m; dy = n[1] * m; }
      const o = (j * W + i) * 4;
      d[o] = Math.round(128 + 127 * dx); d[o + 1] = Math.round(128 + 127 * dy); d[o + 2] = 128; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  mapCache.set(key, url);
  return url;
}

// Rim light and inner shading, baked per shape (drawn on the glass's ::after):
//  - specular: a thin band at the edge, white × |n·L| (Figma: bright on straight edges and the
//    corners facing and opposite the light, none on the two corners across it); on gradient rims
//    only the edges facing the light (Figma keeps a cool gray hairline on the far side)
//  - inner shading: slightly darker inside the edges that face the light, slightly lighter
//    inside the opposite edges, fading out by `shade[2] × depth`.
const lightCache = new Map();
export function lightMap(w, h, r, rc) {
  const facing = rc.rim === 'gradient';
  const kS = (facing ? rc.spec : rc.specAll != null ? rc.specAll : rc.spec) * rc.light;
  const far = facing ? rc.far || 0 : 1;
  const key = [w, h, r, rc.depth, rc.rimWidth, rc.lightAngle, kS, facing, far, rc.shade.join('/')].join(',');
  if (lightCache.has(key)) return lightCache.get(key);
  const W = Math.max(1, Math.round(w * S)), H = Math.max(1, Math.round(h * S));
  const cv = canvas(W, H), ctx = cv.getContext('2d', { willReadFrequently: true }); // CPU-backed: toDataURL is a plain PNG encode, no GPU readback
  const img = ctx.createImageData(W, H), d = img.data;
  const a = ((180 - rc.lightAngle) * Math.PI) / 180, lx = Math.cos(a), ly = Math.sin(a); // -45 -> toward the top-left
  const bw = rc.rimWidth, reach = rc.depth * rc.shade[2], [kd, kl] = rc.shade;
  for (let j = 0; j < H; j++) {
    const py = (j + 0.5) / S;
    for (let i = 0; i < W; i++) {
      const px = (i + 0.5) / S;
      const t = -sdRect(px, py, w, h, r);
      if (t < -0.5 || t > Math.max(reach, bw + 1)) continue;
      const n = inward(px, py, w, h, r);
      const s = Math.max(-1, Math.min(1, -(n[0] * lx + n[1] * ly) / 0.7)); // outward normal · light
      const tt = Math.max(0, t);
      const f = tt < reach ? (1 - tt / reach) * (1 - tt / reach) : 0;
      let br = 0, wa = 0;
      if (s > 0) br = kd * s * f; else wa = kl * -s * f;
      const cov = Math.max(0, Math.min(1, (bw - tt) * S + 0.5));
      const g = s > 0 ? s : -s * far;
      const sp = kS * cov * g * g * (3 - 2 * g);
      const wr = sp + wa * (1 - sp);
      const A = wr + br * (1 - wr);
      if (A <= 0.002) continue;
      const o = (j * W + i) * 4;
      d[o] = d[o + 1] = d[o + 2] = Math.round((wr * 255) / A); d[o + 3] = Math.round(A * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  lightCache.set(key, url);
  return url;
}

// Figma's rim gradient blends in straight alpha; CSS gradients blend premultiplied, which brightens
// the white-to-gray-blue spans. Close stops sampled in straight alpha give Figma's result.
const RIM_STOPS = (() => {
  const us = new Set(RIM_GRADIENT.map((s) => s[4]));
  for (let k = 0; k <= 24; k++) us.add(k / 24);
  return [...us].sort((p, q) => p - q).map((u) => {
    let i = 0; while (i < RIM_GRADIENT.length - 2 && u > RIM_GRADIENT[i + 1][4]) i++;
    const A = RIM_GRADIENT[i], B = RIM_GRADIENT[i + 1], f = Math.max(0, Math.min(1, (u - A[4]) / (B[4] - A[4])));
    const c = [0, 1, 2].map((k) => Math.round((A[k] + (B[k] - A[k]) * f) * 255)), al = (A[3] + (B[3] - A[3]) * f).toFixed(3);
    return `rgba(${c[0]},${c[1]},${c[2]},${al}) ${(((u + 0.08) / 1.19) * 100).toFixed(2)}%`;
  }).join(', ');
})();
// Figma gradientTransform [[.81,.38,-.08],[-.38,.81,.33]]: u = .81·x/w + .38·y/h − .08
const rimAngle = (w, h) => (Math.atan2(0.81 / w, -0.38 / h) * 180) / Math.PI;

export class GlassFX {
  constructor(shadowRoot, tier) {
    this.tier = tier;
    this.filters = new Map();
    this.svg = document.createElementNS(SVGNS, 'svg');
    this.svg.setAttribute('width', '0'); this.svg.setAttribute('height', '0'); this.svg.setAttribute('aria-hidden', 'true');
    this.svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    this.defs = document.createElementNS(SVGNS, 'defs');
    this.svg.appendChild(this.defs);
    shadowRoot.appendChild(this.svg);
    this.dyn = null;
  }
  n(tag, attrs, parent) { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // one filter per distinct shape: blur, then the lens (a neutral flood under the map keeps the
  // backdrop still if the map image is not decoded yet)
  filterFor(rc, w, h, r) {
    const lens = lensOf(rc);
    const key = `lg-${Math.round(w * 2)}x${Math.round(h * 2)}r${Math.round(r * 2)}${lens.key.replace(/[^a-z0-9]/gi, '_')}f${rc.frost}`;
    if (this.filters.has(key)) return key;
    const f = this.n('filter', { id: key, x: -PAD, y: -PAD, width: w + 2 * PAD, height: h + 2 * PAD, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, this.defs);
    this.n('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: sigma(rc), result: 'b' }, f);
    this.n('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'n' }, f);
    this.n('feImage', { href: refractionMap(w, h, r, lens), x: -PAD, y: -PAD, width: w + 2 * PAD, height: h + 2 * PAD, preserveAspectRatio: 'none', result: 'i' }, f);
    const merge = this.n('feMerge', { result: 'm' }, f);
    for (const k of ['n', 'i']) this.n('feMergeNode', { in: k }, merge);
    this.n('feDisplacementMap', { in: 'b', in2: 'm', scale: +(lens.max * 2).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    this.filters.set(key, f);
    return key;
  }

  // The one sheet glass: the home search tray grows into the floating sheet on a single backdrop
  // layer (two half-transparent layers would let the sharp city through mid-morph). Its refraction
  // map is nine tiles (four corners, four 1 pt edges stretched, a neutral middle) so a size change only
  // moves tiles. It holds both lens profiles, the tray's and the sheet's, in one scale and blends them
  // (feComposite arithmetic) as morph() moves blur, lens and fill from the tray recipe to the sheet's.
  dynFilter(r) {
    if (this.dyn && this.dyn.f) return this.dyn.id;
    const la = lensOf(RECIPES.tray), lb = lensOf(RECIPES.sheet), F = Math.max(la.max, lb.max);
    const cap = 32, H0 = cap * 2 + 1, id = 'lg-sheet', lo = -PAD, c0 = cap, c1 = cap + 1, hi = H0 + PAD;
    const f = this.n('filter', { id, x: -PAD, y: -PAD, width: 404, height: 604, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, this.defs);
    const blur = this.n('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: sigma(RECIPES.sheet), result: 'b' }, f);
    this.n('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'n' }, f);
    // source rect of each tile in the (2·cap+1) square: [x0, x1, y0, y1]; edges first, corners on top
    const SRC = { t: [c0, c1, lo, c0], l: [lo, c0, c0, c1], r: [c1, hi, c0, c1], b: [c0, c1, c1, hi], tl: [lo, c0, lo, c0], tr: [c1, hi, lo, c0], bl: [lo, c0, c1, hi], br: [c1, hi, c1, hi] };
    const tiles = [];
    for (const [p, lens] of [['A', la], ['B', lb]]) {
      const names = [];
      for (const k in SRC) {
        const q = SRC[k];
        const im = this.n('feImage', { href: refractionMap(H0, H0, r, lens, q[0], q[1], q[2], q[3], +(lens.max / F).toFixed(4)), x: 0, y: 0, width: 1, height: 1, preserveAspectRatio: 'none', result: p + k }, f);
        tiles.push({ k, im }); names.push(p + k);
      }
      const merge = this.n('feMerge', { result: 'm' + p }, f);
      for (const k of ['n', ...names]) this.n('feMergeNode', { in: k }, merge);
    }
    const mix = this.n('feComposite', { in: 'mA', in2: 'mB', operator: 'arithmetic', k1: 0, k2: 0, k3: 1, k4: 0, result: 'm' }, f);
    this.n('feDisplacementMap', { in: 'b', in2: 'm', scale: +(F * 2).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    this.dyn = { ...(this.dyn || {}), id, f, blur, mix, tiles, cap, w: -1, h: -1, mk: -1, at: {} };
    return id;
  }
  // moving: 1 pt steps while the sheet animates (each change rebuilds the filter), exact at rest.
  // w, h: the visible sheet; the backdrop layer bleeds o pt past it on every side (see apply), so the
  // maps sit o pt in, on the visible edge.
  sizeSheet(w, h, moving) {
    const s = this.dyn; if (!s) return;
    const q = moving ? 1 : 0.5, c = s.cap, o = s.bleed || 0;
    const hh = Math.max(c * 2 + 1, Math.round(h / q) * q), ww = Math.max(c * 2 + 1, Math.round(w * 2) / 2);
    if ((hh !== s.h || ww !== s.w) && this.tier === 'lens' && s.tiles) {
      const mw = ww - 2 * c, mh = hh - 2 * c, e = c + PAD, a = c - 1 + o, z = -PAD + o;
      // tiles: [x, y, width, height]; the edges reach 1 pt under the corners so no seam row shows
      const G = { t: [a, z, mw + 2, e], b: [a, c + mh + o, mw + 2, e], l: [z, a, e, mh + 2], r: [c + mw + o, a, e, mh + 2], tl: [z, z, e, e], tr: [c + mw + o, z, e, e], bl: [z, c + mh + o, e, e], br: [c + mw + o, c + mh + o, e, e] };
      // only what changed (a height change moves 5 tiles and the filter height)
      const set = (node, k, v) => { const id = k + (node === s.f ? '' : node.__k); if (s.at[id] !== v) { s.at[id] = v; node.setAttribute(k, v); } };
      set(s.f, 'width', ww + 2 * (o + PAD)); set(s.f, 'height', hh + 2 * (o + PAD));
      for (const t of s.tiles) { const g = G[t.k]; t.im.__k = t.im.__k || t.k + t.im.getAttribute('result'); set(t.im, 'x', g[0]); set(t.im, 'y', g[1]); set(t.im, 'width', g[2]); set(t.im, 'height', g[3]); }
    }
    s.h = hh; s.w = ww;
    // the rim gradient's direction depends on the box (Figma's gradient transform is relative): kept up
    // while the sheet moves (when it turns by more than 0.5°), exact at rest
    if (s.node && this.tier !== 'solid') {
      const ang = +rimAngle(ww, hh).toFixed(1);
      if (s.ra == null || Math.abs(ang - s.ra) > (moving ? 0.5 : 0.05)) {
        s.ra = ang;
        s.node.style.setProperty('--lg-rim', `linear-gradient(${ang}deg, ${RIM_STOPS})`);
      }
    }
  }
  // m: 0 = home search tray, 1 = floating sheet
  morph(m) {
    const s = this.dyn; if (!s || !s.node) return;
    const k = Math.round(Math.max(0, Math.min(1, m)) * 240); if (k === s.mk) return; s.mk = k;
    const a = RECIPES.tray, b = RECIPES.sheet, mm = k / 240;
    const sig = +(sigma(a) + (sigma(b) - sigma(a)) * mm).toFixed(2);
    const st = s.node.style;
    if (this.tier === 'lens' && s.mix) { s.blur.setAttribute('stdDeviation', sig); s.mix.setAttribute('k2', +(1 - mm).toFixed(4)); s.mix.setAttribute('k3', +mm.toFixed(4)); }
    else if (this.tier === 'frost') { st.backdropFilter = st.webkitBackdropFilter = `blur(${sig}px)`; }
    if (this.tier !== 'solid') st.background = rgba(mix(a.fill, b.fill, mm));
    // the sheet's own rim and light come in as the tray's (a decor layer above it) go
    const deco = Math.max(0, Math.min(1, (mm - 0.05) / 0.45));
    st.setProperty('--lg-deco', String(+(deco * deco * (3 - 2 * deco)).toFixed(3)));
  }

  // Build (and cache) what a later apply() of this shape uses: its light map and, for the lens, its filter
  // and refraction map. Touches no element, so the screen that first shows the shape finds them ready.
  warm(kind, w, h, r, o = {}) {
    if (this.tier === 'solid' || !w || !h) return;
    const rc = { ...RECIPES[kind], ...(o.depth ? { depth: o.depth } : {}), ...(o.rim ? { rim: o.rim } : {}) };
    r = Math.min(r, w / 2, h / 2);
    lightMap(w, h, r, rc);
    if (this.tier === 'lens') this.filterFor(rc, w, h, r);
  }

  // Apply a recipe to an element. w/h/r default to the element's own layout box.
  // o: { w, h, r, depth, rim: 'none', shadow: false, fill, onSheet (a control sitting on a sheet),
  //      dynamic (the box resizes: the light is drawn as a nine-slice; for 'sheet', the morphing
  //      sheet glass), decor (rim and light only, no fill or backdrop), bleed (pt: the backdrop layer
  //      reaches this far past the box, inside a parent that clips it to the box's rounded shape, so the
  //      browser's inward rounding of backdrop bounds never leaves the edge's last device row unfiltered;
  //      rim and light stay on the box) }
  // Returns false (and does nothing) if the element has no size yet.
  apply(node, kind, o = {}) {
    const rc = { ...RECIPES[kind], ...(o.depth ? { depth: o.depth } : {}), ...(o.rim ? { rim: o.rim } : {}) };
    const w = o.w || node.offsetWidth, h = o.h || node.offsetHeight;
    if (!w || !h) return false;
    const r = Math.min(o.r != null ? o.r : parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0, w / 2, h / 2);
    const solid = this.tier === 'solid';
    node.classList.remove('lg-grad', 'lg-line', 'lg-dyn', 'lg-bleed');
    node.classList.add('lg');
    const st = node.style;
    if (o.bleed) { node.classList.add('lg-bleed'); st.setProperty('--lg-bleed', o.bleed + 'px'); st.setProperty('--lg-r', r + 'px'); }
    const [ox, oy, blur, sr, sg, sb, sa] = rc.shadow;
    st.setProperty('--lg-shadow', o.shadow === false || o.decor ? 'none' : `${ox}px ${oy}px ${blur}px rgba(${sr},${sg},${sb},${sa})`);
    // rim
    if (solid && rc.rim !== 'none') {
      node.classList.add('lg-line');
      st.setProperty('--lg-rim-line', rgba(rc.rim === 'solid' ? SOLID.chromeRim : SOLID.rim));
      st.setProperty('--lg-rim-w', (rc.rim === 'solid' ? 0.75 : 1) + 'px');
    } else if (rc.rim === 'gradient') {
      node.classList.add('lg-grad');
      st.setProperty('--lg-rim', `linear-gradient(${rimAngle(w, h).toFixed(1)}deg, ${RIM_STOPS})`);
      st.setProperty('--lg-rim-w', rc.rimWidth + 'px');
    } else if (rc.rim === 'solid') {
      node.classList.add('lg-line');
      st.setProperty('--lg-rim-line', rgba(rc.rimColor));
      st.setProperty('--lg-rim-w', rc.rimWidth + 'px');
    }
    // light (none in Reduce Transparency: Figma shows no specular there)
    if (solid) {
      st.setProperty('--lg-light', 'none');
    } else if (o.dynamic) {
      // nine-slice: corners and the shading band in the caps, never more than half the box
      const cap = Math.min(Math.ceil(Math.max(r, rc.depth * rc.shade[2], rc.rimWidth)) + 1, Math.floor((Math.min(w, h) - 1) / 2)), side = cap * 2 + 1;
      node.classList.add('lg-dyn');
      st.setProperty('--lg-light', `url("${lightMap(side, side, r, rc)}")`);
      st.setProperty('--lg-slice', String(cap * S));
      st.setProperty('--lg-cap', cap + 'px');
    } else {
      st.setProperty('--lg-light', `url("${lightMap(w, h, r, rc)}")`);
    }
    // fill + backdrop
    if (o.decor) { st.background = 'none'; st.backdropFilter = st.webkitBackdropFilter = 'none'; return true; }
    if (solid) {
      st.background = rgba(o.onSheet ? SOLID.onSheet : SOLID.fill);
      st.backdropFilter = 'none'; st.webkitBackdropFilter = 'none';
      return true;
    }
    st.background = rgba(o.fill || rc.fill);
    const sheet = kind === 'sheet' && o.dynamic;
    if (this.tier === 'lens') {
      const id = sheet ? this.dynFilter(r) : this.filterFor(rc, w, h, r);
      st.backdropFilter = `url(#${id})`;
      node.dataset.lg = id;
    } else {
      const frost = `blur(${sigma(rc)}px)`;
      st.webkitBackdropFilter = frost; st.backdropFilter = frost;
    }
    if (sheet) { if (!this.dyn) this.dyn = { node: null, mk: -1, cap: 32, w: -1, h: -1, at: {} }; Object.assign(this.dyn, { node, mk: -1, bleed: o.bleed || 0, w: -1, h: -1, ra: null }); }
    return true;
  }
}

// CSS for every glass element (rim on ::before, light on ::after, shadow on the element)
export const GLASS_CSS = `
.lg { box-shadow: var(--lg-shadow); }
.lg::before, .lg::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: var(--lg-deco, 1); }
.lg-grad::before { padding: var(--lg-rim-w); background: var(--lg-rim);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.lg-line::before { box-shadow: inset 0 0 0 var(--lg-rim-w) var(--lg-rim-line); }
.lg::after { background: var(--lg-light) 0 0 / 100% 100% no-repeat; }
/* pressed: a darker tint on top (never opacity, which would show the sharp city through the glass) */
.lg.pr::after { background-color: rgba(0,0,0,.1); }
/* bleed: the backdrop box reaches past the shape (clipped by the parent); rim and light stay on it */
.lg-bleed { inset: calc(-1 * var(--lg-bleed)) !important; border-radius: calc(var(--lg-r) + var(--lg-bleed)) !important; }
.lg-bleed::before, .lg-bleed::after { inset: var(--lg-bleed); border-radius: var(--lg-r); }
.lg-dyn::after { box-sizing: border-box; background: none; border-style: solid; border-width: var(--lg-cap); border-color: transparent;
  border-image-source: var(--lg-light); border-image-slice: var(--lg-slice) fill; border-image-width: var(--lg-cap); border-image-repeat: stretch; }
`;

// Is anything between the twin and the page cutting the glass off from what is behind it?
// A backdrop root: opacity < 1, filter, mask, clip-path, mix-blend-mode, backdrop-filter,
// transform-style: preserve-3d (three.js CSS3DRenderer sets it) or will-change naming one of those,
// on the host or any ancestor in the flat tree (through slots and shadow hosts); or an iframe.
export function backdropRoots(host) {
  const out = [];
  const name = (n) => n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList.length ? '.' + [...n.classList].join('.') : '');
  const up = (n) => n.assignedSlot || n.parentElement || (n.parentNode && n.parentNode.host) || null;
  for (let n = host; n && n.nodeType === 1; n = up(n)) {
    const cs = getComputedStyle(n), why = [];
    if (parseFloat(cs.opacity) < 1) why.push('opacity ' + cs.opacity);
    if (cs.filter && cs.filter !== 'none') why.push('filter');
    const mask = cs.maskImage || cs.webkitMaskImage; if (mask && mask !== 'none') why.push('mask');
    if (cs.clipPath && cs.clipPath !== 'none') why.push('clip-path');
    if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') why.push('mix-blend-mode');
    const bdf = cs.backdropFilter || cs.webkitBackdropFilter; if (bdf && bdf !== 'none') why.push('backdrop-filter');
    if (cs.transformStyle === 'preserve-3d') why.push('transform-style: preserve-3d');
    if (/opacity|filter|mask|clip-path|mix-blend-mode/.test(cs.willChange)) why.push('will-change: ' + cs.willChange);
    if (why.length) out.push(name(n) + ': ' + why.join(', '));
  }
  try { if (window.top !== window) out.push('the twin is inside an iframe: its glass only sees the iframe'); } catch (e) { out.push('the twin is inside a cross-origin iframe'); }
  return out;
}

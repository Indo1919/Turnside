// Coordinates. Scene meters are pipeline/film/build_scene.py's projection
// (x east, y north from 40.7350, -73.9950); Three.js uses (x, z, -y).
export const LAT0 = 40.735, LON0 = -73.995;
export const KX = Math.cos((LAT0 * Math.PI) / 180) * 111320;
export const KY = 110574;
export const W = 402, H = 874;          // design canvas, pt
export const CX = 201, CY = 437;        // screen center the pose refers to

export const toScene = (lat, lng) => ({ x: (lng - LON0) * KX, y: (lat - LAT0) * KY });
export const toLatLng = (x, y) => ({ lat: LAT0 + y / KY, lng: LON0 + x / KX });
// meters per pt at a web-map zoom level (256 px tiles)
export const mpp = (zoom, lat) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;

// The twin's own 2D projector: pose center at (CX, CY); heading = compass bearing of screen-up, degrees
// (Figma's zoomed-out maps are turned 15°, its neighborhood maps about 7°: Manhattan stands upright).
export function projector2D(pose) {
  const m = mpp(pose.zoom, pose.lat);
  const c = toScene(pose.lat, pose.lng);
  const t = ((pose.heading || 0) * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
  return (lat, lng) => {
    const p = toScene(lat, lng), dx = p.x - c.x, dy = p.y - c.y;
    return { x: CX + (co * dx - si * dy) / m, y: CY - (si * dx + co * dy) / m, visible: true };
  };
}

// Pose that puts a place at screen point (sx, sy) at a zoom (and heading).
export function poseFor(lat, lng, zoom, sx = CX, sy = CY, heading = 0) {
  const m = mpp(zoom, lat);
  const p = toScene(lat, lng);
  const t = (heading * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
  const xr = (sx - CX) * m, yr = (CY - sy) * m; // offset on screen, in meters; turned back to the map
  const c = { x: p.x - (co * xr + si * yr), y: p.y - (-si * xr + co * yr) };
  const ll = toLatLng(c.x, c.y);
  return { lat: ll.lat, lng: ll.lng, zoom, pitch: 0, heading };
}

// ---------- offline fallback basemap (only when no 3D city is behind the twin) ----------
export async function loadBasemap(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  let o = 4;
  const layers = [];
  for (let L = 0; L < 3; L++) {
    const n = dv.getUint32(o, true); o += 4;
    const polys = [];
    for (let i = 0; i < n; i++) {
      const k = dv.getUint16(o, true), h = dv.getUint16(o + 2, true); o += 4;
      const pts = new Int16Array(buf.slice(o, o + k * 4)); o += k * 4;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let j = 0; j < pts.length; j += 2) {
        const x = pts[j], y = pts[j + 1];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      polys.push({ pts, h, x0, x1, y0, y1 });
    }
    layers.push(polys);
  }
  // grid index for buildings (200 m cells)
  const G = 200, grid = new Map();
  layers[2].forEach((p, i) => {
    for (let gx = Math.floor(p.x0 / G); gx <= Math.floor(p.x1 / G); gx++)
      for (let gy = Math.floor(p.y0 / G); gy <= Math.floor(p.y1 / G); gy++) {
        const key = gx * 100000 + gy;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(i);
      }
  });
  return { land: layers[0], parks: layers[1], buildings: layers[2], grid, G };
}

const COLORS = { water: '#A3D6F5', land: '#F4F2ED', park: '#CDEAC0', bld: '#E4E2DD', bldEdge: '#D6D3CD', bldTall: '#DEDCD6' };

export function drawBasemap(ctx, map, pose, scale, districts) {
  const m = mpp(pose.zoom, pose.lat);
  const c = toScene(pose.lat, pose.lng);
  const s = scale / m;
  const t = ((pose.heading || 0) * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLORS.water;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // world -> canvas px (turned by the heading about the pose center)
  ctx.setTransform(s * co, -s * si, -s * si, -s * co, scale * CX - s * (co * c.x - si * c.y), scale * CY + s * (si * c.x + co * c.y));
  // visible world box: the screen's corners turned back to the map
  let vx0 = Infinity, vx1 = -Infinity, vy0 = Infinity, vy1 = -Infinity;
  for (const [sx, sy] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    const xr = (sx - CX) * m, yr = (CY - sy) * m, x = c.x + co * xr + si * yr, y = c.y - si * xr + co * yr;
    vx0 = Math.min(vx0, x); vx1 = Math.max(vx1, x); vy0 = Math.min(vy0, y); vy1 = Math.max(vy1, y);
  }
  const path = (p) => {
    const a = p.pts;
    ctx.moveTo(a[0], a[1]);
    for (let j = 2; j < a.length; j += 2) ctx.lineTo(a[j], a[j + 1]);
    ctx.closePath();
  };
  const vis = (p) => !(p.x1 < vx0 || p.x0 > vx1 || p.y1 < vy0 || p.y0 > vy1);
  ctx.fillStyle = COLORS.land; ctx.beginPath(); map.land.forEach((p) => vis(p) && path(p)); ctx.fill();
  ctx.fillStyle = COLORS.park; ctx.beginPath(); map.parks.forEach((p) => vis(p) && path(p)); ctx.fill();
  if (m <= 6) { // street zoom: buildings (city zoom shows none, as in Maps)
    // buildings: index lookup
    const G = map.G, seen = new Set();
    ctx.beginPath();
    for (let gx = Math.floor(vx0 / G); gx <= Math.floor(vx1 / G); gx++)
      for (let gy = Math.floor(vy0 / G); gy <= Math.floor(vy1 / G); gy++) {
        const list = map.grid.get(gx * 100000 + gy);
        if (!list) continue;
        for (const i of list) { if (seen.has(i)) continue; seen.add(i); path(map.buildings[i]); }
      }
    ctx.fillStyle = COLORS.bld; ctx.fill();
    ctx.lineWidth = 0.6 / s * scale; ctx.strokeStyle = COLORS.bldEdge; ctx.stroke();
  }
  // Turnside activity: each neighborhood's area tinted over the map, as in Figma ({rings, fill, stroke})
  for (const d of districts || []) {
    ctx.beginPath();
    for (const r of d.rings) { ctx.moveTo(r[0], r[1]); for (let j = 2; j < r.length; j += 2) ctx.lineTo(r[j], r[j + 1]); ctx.closePath(); }
    ctx.fillStyle = d.fill; ctx.fill('evenodd');
    if (d.stroke) { ctx.lineWidth = 1.1 / s * scale; ctx.lineJoin = 'round'; ctx.strokeStyle = d.stroke; ctx.stroke(); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

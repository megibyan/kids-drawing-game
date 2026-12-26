// A pattern drawn like a snowflake: one stroke becomes six arms, both ways round, in every colour of the painting table.
// The drawing is a see-through picture. It is sewn on the cloth (or cut out of it) once, in rows, everywhere or along the hem.
import * as THREE from 'three';
export const ARMS = 6;
const TAU = Math.PI * 2;
/** An empty round sheet. `clear` tells the save that the picture is see-through. */
export function starArt(was) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  if (was) c.getContext('2d').drawImage(was.tex, 0, 0);
  const n = 48;
  return {
    points: Array.from({ length: n }, (_, i) => [Math.round(Math.sin((i / n) * TAU) * 1000) / 1000, Math.round(Math.cos((i / n) * TAU) * 1000) / 1000]),
    lines: [],
    relief: null,
    frame: { x: 0, y: 0, s: 1 },
    tex: c,
    url: null,
    finish: 'glass',
    more: { clear: 1 },
  };
}
/** All twelve places of one point of the 512 picture. */
export function turned([u, v]) {
  const x = u - 256,
    y = v - 256,
    o = [];
  for (let k = 0; k < ARMS; k++)
    for (const m of [1, -1]) {
      const a = (k / ARMS) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      o.push([256 + x * m * c - y * s, 256 + x * m * s + y * c]);
    }
  return o;
}
/** The table for it: a round of the child's own cloth with six faint lines, and the drawing on it. */
export function starTable(art, cloth) {
  const g = new THREE.Group(),
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = 512;
  x.drawImage(cloth, 156, 156, 200, 200, 0, 0, 512, 512);
  x.fillStyle = 'rgba(27,42,99,.10)';
  x.fillRect(0, 0, 512, 512);
  x.lineCap = 'round';
  for (const [col, w, d] of [
    ['rgba(27,42,99,.35)', 7, []],
    ['rgba(255,255,255,.85)', 4, [2, 14]],
  ]) {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.setLineDash(d);
    for (let k = 0; k < ARMS; k++) {
      x.beginPath();
      x.moveTo(256, 256);
      x.lineTo(256 + Math.sin((k / ARMS) * TAU) * 215, 256 - Math.cos((k / ARMS) * TAU) * 215);
      x.stroke();
    }
  }
  const map = new THREE.CanvasTexture(c),
    top = new THREE.CanvasTexture(art.tex);
  map.colorSpace = top.colorSpace = THREE.SRGBColorSpace;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.055, 14, 72), new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.55 })),
    back = new THREE.Mesh(new THREE.CircleGeometry(1.01, 72), new THREE.MeshBasicMaterial({ map, toneMapped: false })),
    body = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ map: top, transparent: true, toneMapped: false }));
  const uv = body.geometry.attributes.uv,
    p = body.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.3 + 0.5, p.getY(i) / 2.3 + 0.5);
  body.position.z = 0.004;
  g.add(back, rim, body);
  g.userData.body = body;
  g.userData.dispose = () => g.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.map && o.material.map.dispose(), o.material.dispose()));
  return g;
}

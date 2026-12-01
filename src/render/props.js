// The things the player looks at most: the ball, the cup and flagstick, the shot tracer and the aim guides.
import * as THREE from 'three';
import { canvasTexture, dimpleNormals } from './textures.js';

export function buildProps(Y, scene, track) {
  const c = Y.c, [px, pz] = Y.pin, py = Y.hAt(px, pz);
  const white = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#f4f3ee'), roughness: 0.45 }));
  // cup with its white liner, tilted to the green's slope
  const gr = Y.grad(px, pz); const rot = new THREE.Euler(-Math.PI / 2 + gr[1] * 0.9, 0, -gr[0] * 0.9);
  const cup = new THREE.Mesh(track(new THREE.CircleGeometry(0.12, 32)), track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#080a08'), polygonOffset: true, polygonOffsetFactor: -2 })));
  cup.rotation.copy(rot); cup.position.set(px, py + 0.012, pz); scene.add(cup);
  const liner = new THREE.Mesh(track(new THREE.RingGeometry(0.12, 0.145, 32)), track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#ecefe9'), polygonOffset: true, polygonOffsetFactor: -2 })));
  liner.rotation.copy(rot); liner.position.copy(cup.position); scene.add(liner);
  // flagstick
  const pin = new THREE.Group(); pin.position.set(px, py, pz); scene.add(pin);
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.03, 2.5, 10)), white); pole.position.y = 1.25; pole.castShadow = true; pin.add(pole);
  let flag = null;
  if (c.basket) {
    const b = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 16, 3, true)), track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#b8582e'), roughness: 0.9, side: THREE.DoubleSide })));
    b.position.y = 2.32; b.castShadow = true; pin.add(b);
  } else {
    const fc = document.createElement('canvas'); fc.width = 256; fc.height = 176; const fx = fc.getContext('2d'); fx.fillStyle = c.flag; fx.fillRect(0, 0, 256, 176);
    for (let y = 0; y < 176; y += 3) { fx.fillStyle = 'rgba(0,0,0,.04)'; fx.fillRect(0, y, 256, 1); }
    fx.fillStyle = ['#ffffff', '#f2cc3c', '#e6c84a'].includes(c.flag) ? c.col[0] : '#ffffff'; fx.font = '800 104px "Big Shoulders Display", sans-serif'; fx.textAlign = 'center'; fx.textBaseline = 'middle'; fx.fillText(String(c.hole), 128, 96);
    const fg = track(new THREE.PlaneGeometry(0.8, 0.55, 16, 6)); fg.translate(0.4, 0, 0);
    flag = new THREE.Mesh(fg, track(new THREE.MeshStandardMaterial({ map: track(canvasTexture(fc)), side: THREE.DoubleSide, roughness: 0.8 })));
    flag.position.y = 2.22; flag.castShadow = true; flag.userData.base = Float32Array.from(fg.attributes.position.array); pin.add(flag);
  }
  // tee markers
  const tm = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#2a5fb3'), roughness: 0.35, metalness: 0.1 })), tg = track(new THREE.SphereGeometry(0.09, 16, 10));
  for (const dx of [-3.5, 3.5]) { const t = new THREE.Mesh(tg, tm); t.position.set(Y.tee[0] + dx, Y.hAt(Y.tee[0] + dx, -3) + 0.06, -3); t.castShadow = true; scene.add(t); }
  // ball, slightly larger than life so it reads on screen, with real dimples
  const dn = track(dimpleNormals());
  const ball = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 40, 24)), track(new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#ffffff'), roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, normalMap: dn, normalScale: new THREE.Vector2(0.6, 0.6) })));
  ball.castShadow = true; scene.add(ball);
  const blob = new THREE.Mesh(track(new THREE.CircleGeometry(0.09, 24)), track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#000'), transparent: true, opacity: 0.35, depthWrite: false })));
  blob.rotation.x = -Math.PI / 2; scene.add(blob);
  // tracer, aim arc and landing ring
  const trG = track(new THREE.BufferGeometry()); trG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1200 * 3), 3)); trG.setDrawRange(0, 0);
  const tracer = new THREE.Line(trG, track(new THREE.LineBasicMaterial({ color: new THREE.Color('#ffffff'), transparent: true, opacity: 0.75 }))); tracer.frustumCulled = false; scene.add(tracer);
  const aimG = track(new THREE.BufferGeometry()); aimG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3)); aimG.setDrawRange(0, 0);
  const aim = new THREE.Line(aimG, track(new THREE.LineDashedMaterial({ color: new THREE.Color('#fff7d6'), dashSize: 0.9, gapSize: 0.6, transparent: true, opacity: 0.95, depthTest: false })));
  aim.frustumCulled = false; aim.renderOrder = 5; scene.add(aim);
  const land = new THREE.Mesh(track(new THREE.RingGeometry(0.88, 1, 48)), track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff7d6'), transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })));
  land.rotation.x = -Math.PI / 2; land.renderOrder = 6; land.visible = false; scene.add(land);
  return { ball, blob, tracer, aim, land, flag, pin };
}

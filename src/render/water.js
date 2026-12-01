// The sea (with live reflections when the device can afford them) and the darker, stiller water of burns and creeks.
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { waterNormals } from './textures.js';

export function buildWater(Y, sky, scene, Q, track) {
  const normals = track(waterNormals());
  const out = { update() {} };
  if (Y.sea !== undefined) {
    const geo = track(new THREE.PlaneGeometry(12000, 12000));
    if (Q.reflect) {
      const water = new Water(geo, { textureWidth: Q.reflect, textureHeight: Q.reflect, waterNormals: normals, sunDirection: sky.sunDir.clone(), sunColor: new THREE.Color(sky.LT.sun),
        waterColor: new THREE.Color('#0d3340'), distortionScale: 2.2, fog: true, alpha: 1 });
      water.rotation.x = -Math.PI / 2; water.position.y = Y.sea; water.material.uniforms.size.value = 0.6; track(water.material); track(water.material.uniforms.mirrorSampler.value);
      scene.add(water); out.update = (dt) => { water.material.uniforms.time.value += dt * 0.35; };
    } else {
      normals.repeat.set(900, 900);
      const m = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#0f3442'), roughness: 0.08, metalness: 0.1, normalMap: normals, normalScale: new THREE.Vector2(0.22, 0.22) }));
      const sea = new THREE.Mesh(geo, m); sea.rotation.x = -Math.PI / 2; sea.position.y = Y.sea; scene.add(sea);
      out.update = (dt) => { normals.offset.x += dt * 0.004; normals.offset.y += dt * 0.002; };
    }
  }
  const creekN = track(waterNormals(128)); creekN.repeat.set(0.05, 0.05);
  const creekMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#1d3226'), roughness: 0.05, metalness: 0.1, normalMap: creekN, normalScale: new THREE.Vector2(0.25, 0.25) }));
  const E = Y.E, cl = (v, a, b) => Math.min(Math.max(v, a), b);
  for (const h of Y.hz.filter((h) => h.k === 'water')) {
    const pts = h.shape.pts.filter((p) => p[0] > E.x0 && p[0] < E.x1 && p[1] > E.z0 && p[1] < E.z1);
    const bh = pts.map((p) => Y.hAt(p[0], p[1])).sort((a, b) => a - b); const level = bh[Math.floor(bh.length * 0.4)] + 0.15;
    const shape = new THREE.Shape(h.shape.pts.map((p) => new THREE.Vector2(cl(p[0], E.x0, E.x1), -cl(p[1], E.z0, E.z1))));
    const g = track(new THREE.ShapeGeometry(shape)); g.rotateX(-Math.PI / 2);
    const uvs = g.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 0.05, uvs.getY(i) * 0.05);
    const m = new THREE.Mesh(g, creekMat); m.position.y = level; m.receiveShadow = true; scene.add(m);
  }
  const base = out.update; out.update = (dt) => { base(dt); creekN.offset.x += dt * 0.01; };
  return out;
}

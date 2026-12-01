// Assembles a hole: sky and light, terrain, water, trees and flowers, the clubhouse and landmarks, wildlife and props.
import * as THREE from 'three';
import { buildSky } from './sky.js';
import { buildTerrainMesh } from './terrainMesh.js';
import { buildWater } from './water.js';
import { buildTrees, buildTufts, buildFlora } from './trees.js';
import { buildGrass } from './grass.js';
import { buildClubhouse } from './clubhouse.js';
import { buildLandmarks } from './landmarks.js';
import { buildLife } from './life.js';
import { buildProps } from './props.js';
import { SWAY } from './sway.js';

export function buildCourseScene(Y, paint, photo, renderer, Q) {
  const disposables = []; const track = (o) => { disposables.push(o); return o; };
  const scene = new THREE.Scene();
  const sky = buildSky(Y.c.light, renderer, track); scene.add(sky.mesh);
  scene.environment = sky.env; scene.environmentIntensity = 0.55;
  scene.fog = new THREE.FogExp2(new THREE.Color(sky.LT.fog), sky.LT.dens);
  const hemi = new THREE.HemisphereLight(new THREE.Color(sky.LT.hs), new THREE.Color(sky.LT.hg), sky.LT.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(new THREE.Color(sky.LT.sun), sky.LT.I); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
  const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 700; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sc.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);
  scene.add(buildTerrainMesh(Y, paint, photo, renderer, track));
  const water = buildWater(Y, sky, scene, Q, track);
  buildTrees(Y, scene, photo, track); buildTufts(Y, scene, track); buildFlora(Y, scene, track);
  const grass = buildGrass(Y, scene, Q, track);
  const bigFlags = buildClubhouse(Y, scene, track); buildLandmarks(Y, scene, track);
  const life = buildLife(Y, scene, track);
  const props = buildProps(Y, scene, track);
  return {
    scene, sky, sun, water, grass, life, bigFlags, ...props, LT: sky.LT,
    /** Per-frame motion that is not gameplay: wind, water, clouds, flags, birds. */
    animate(dt, t, wind, focus) {
      SWAY.time.value = t; sky.mat.uniforms.time.value = t; water.update(dt); life.update(dt, t);
      if (Y.windmillHub) Y.windmillHub.rotation.z += dt * 0.4;
      const str = 0.4 + wind.mph / 25;
      for (const fm of (props.flag ? [props.flag] : []).concat(bigFlags)) {
        const p = fm.geometry.attributes.position, base = fm.userData.base, big = fm.userData.big ? 2.4 : 1;
        for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin((t * (4 + str * 3)) / Math.sqrt(big) - (x * 7) / big) * 0.07 * x * str); }
        p.needsUpdate = true; fm.geometry.computeVertexNormals(); if (fm.userData.big) fm.rotation.y = -wind.a + Math.PI / 2;
      }
      props.pin.rotation.y = -wind.a + Math.PI / 2;
      sun.position.set(focus.x + sky.sunDir.x * 300, focus.y + sky.sunDir.y * 300, focus.z + sky.sunDir.z * 300); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    },
    dispose() { for (const d of disposables) d.dispose && d.dispose(); },
  };
}

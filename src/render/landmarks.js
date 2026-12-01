// Landmarks that make each place itself: lighthouses, windmills, the Old Course Hotel, the Mountains of Mourne,
// stone bridges over the burns, the wall by the Road Hole, Ailsa Craig, and the hazard stakes of the course.
import * as THREE from 'three';
import { canvasTexture } from './textures.js';
import { makeNoise, TAU } from '../lib/math.js';

function archBridge(len, wid, rise, track, mat){
  const s=new THREE.Shape(); s.moveTo(-len/2,0); s.lineTo(-len/2,0.7); s.quadraticCurveTo(0,rise+0.9,len/2,0.7); s.lineTo(len/2,0); s.lineTo(len*0.32,0); s.quadraticCurveTo(0,rise*0.85,-len*0.32,0); s.lineTo(-len/2,0);
  const g=track(new THREE.ExtrudeGeometry(s,{depth:wid,bevelEnabled:false})); g.translate(0,0,-wid/2); const m=new THREE.Mesh(g,mat); m.castShadow=true; m.receiveShadow=true; return m;
}
export function buildLandmarks(Y, scene, track){
  const dummy=new THREE.Object3D();
  // stakes
  const stakes=[]; for(const h of Y.hz){ const col=h.k==='oob'?'#ffffff': h.k==='water'?'#f2c230':'#d02a2a'; let last=null;
    for(const p of h.shape.pts){ if(p[0]<Y.B.x0-4||p[0]>Y.B.x1+4||p[1]<Y.B.z0-4||p[1]>Y.B.z1+4) continue; if(last && Math.hypot(p[0]-last[0],p[1]-last[1])<16) continue;
      if(h.k!=='oob' && Y.M.sea.get(p[0],p[1])>0.45) continue; stakes.push([p[0],p[1],col]); last=p; } }
  if (stakes.length){ const g=track(new THREE.CylinderGeometry(0.05,0.05,1,6)); g.translate(0,0.5,0); const m=track(new THREE.MeshStandardMaterial({roughness:0.6}));
    const im=new THREE.InstancedMesh(g,m,stakes.length); stakes.forEach((s,i)=>{ dummy.position.set(s[0],Y.hAt(s[0],s[1]),s[1]); dummy.rotation.set(0,0,0); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i,dummy.matrix); im.setColorAt(i,new THREE.Color(s[2])); });
    im.castShadow=true; scene.add(im); }
  // landmarks
  const stone=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#bdb3a2'),roughness:0.9})), white=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#f2f1ec'),roughness:0.6})), dark=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#2c2f33'),roughness:0.7})), roofM=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#4b4c52'),roughness:0.8}));
  const place=(mesh,x,z,dy=0)=>{ mesh.position.set(x,Y.hAt(x,z)+dy,z); mesh.castShadow=true; mesh.receiveShadow=true; scene.add(mesh); return mesh; };
  if (Y.lay.lighthouse){ const [lx,lv]=Y.lay.lighthouse, lz=-lv*Y.L; const tw=new THREE.Mesh(track(new THREE.CylinderGeometry(1.6,2.3,20,20)),white); tw.geometry.translate(0,10,0); place(tw,lx,lz);
    const lant=new THREE.Mesh(track(new THREE.CylinderGeometry(1.3,1.3,2.2,12)),track(new THREE.MeshStandardMaterial({color:new THREE.Color('#fff6c8'),emissive:new THREE.Color('#ffe9a0'),emissiveIntensity:0.6}))); place(lant,lx,lz,21.1);
    const cap=new THREE.Mesh(track(new THREE.ConeGeometry(1.7,1.8,12)),dark); place(cap,lx,lz,23.1);
    const house=new THREE.Mesh(track(new THREE.BoxGeometry(9,4.5,6)),white); house.geometry.translate(0,2.25,0); place(house,lx+7,lz+4); }
  if (Y.lay.windmill){ const [wx,wv]=Y.lay.windmill, wz=-wv*Y.L; const shingle=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#8a8174'),roughness:0.95}));
    const tw=new THREE.Mesh(track(new THREE.CylinderGeometry(2.4,4,16,8)),shingle); tw.geometry.translate(0,8,0); place(tw,wx,wz);
    const cap=new THREE.Mesh(track(new THREE.ConeGeometry(3,3.4,8)),roofM); place(cap,wx,wz,17.6);
    const hub=new THREE.Group(); const bladeG=track(new THREE.BoxGeometry(1.4,9,0.15)); bladeG.translate(0,4.6,0); for(let i=0;i<4;i++){ const b=new THREE.Mesh(bladeG,white); b.rotation.z=i*Math.PI/2; b.castShadow=true; hub.add(b); }
    hub.position.set(wx,Y.hAt(wx,wz)+15,wz+3.2); scene.add(hub); Y.windmillHub=hub; }
  for(const h of Y.hz.filter(h=>h.hotel)){ const L=Y.L; const winTex=(()=>{ const cv=document.createElement('canvas'); cv.width=256; cv.height=128; const x=cv.getContext('2d'); x.fillStyle='#c9bfae'; x.fillRect(0,0,256,128);
      x.fillStyle='#3d4248'; for(let i=0;i<16;i++) for(let j=0;j<5;j++) x.fillRect(6+i*16,8+j*24,9,13); const t=canvasTexture(cv); t.wrapS=THREE.RepeatWrapping; t.repeat.set(3,1); return track(t); })();
    const wall=track(new THREE.MeshStandardMaterial({map:winTex,roughness:0.9}));
    [[95,-0.12*L,90,16,26],[120,-0.28*L,30,14,40],[80,-0.3*L,40,10,24]].forEach(([x,z,w,hh,d])=>{ const b=new THREE.Mesh(track(new THREE.BoxGeometry(w,hh,d)),[wall,wall,roofM,roofM,wall,wall]); b.geometry.translate(0,hh/2,0); place(b,x,z,-0.4); }); }
  if (Y.lay.mountains){ const mm=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#5e6a62'),roughness:1, flatShading:true}));
    [[-700,-1900,620,1100],[-100,-2300,780,1300],[600,-2000,560,1000],[1200,-2500,700,1200],[-1300,-2400,520,1000]].forEach(([x,z,h,rr],i)=>{ const g=track(new THREE.ConeGeometry(rr,h,9,4)); const p=g.attributes.position; const n=makeNoise(i+3);
      for(let k=0;k<p.count;k++){ const y=p.getY(k); p.setX(k,p.getX(k)*(1+0.18*n(p.getX(k)/200,p.getZ(k)/200))); p.setY(k,y+40*n(p.getX(k)/150+3,p.getZ(k)/150)); } g.computeVertexNormals();
      const m=new THREE.Mesh(g,mm); m.position.set(x,h/2-40,z+Y.green.z); scene.add(m); }); }

  const c=Y.c, stoneM=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#a39a8a'),roughness:0.95}));
  const bridgeAt=(x,v,len,rot)=>{ const z=-v*Y.L; const b=archBridge(len,2.4,1.4,track,stoneM); b.rotation.y=rot; const y=Math.max(Y.hAt(x,z-len/2*Math.cos(rot)),Y.hAt(x,z+len/2*Math.cos(rot)))-0.5; b.position.set(x,y,z); scene.add(b); };
  if (c.id==='au') bridgeAt(-17,0.845,14,Math.PI/2);
  if (c.id==='car'){ bridgeAt(24,0.892,12,Math.PI/2); bridgeAt(-22,0.18,12,Math.PI/2+0.12); }
  if (c.id==='me') bridgeAt(-26,0.875,11,Math.PI/2);
  if (c.id==='sa'){ const road=Y.hz.find(h=>h.label==='The road'); if(road){ const pts=road.shape.pts.filter(p=>p[0]>-80&&p[0]<Y.B.x1&&p[1]>Y.B.z0&&p[1]<Y.B.z1); const segs=[];
      for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i]; const l=Math.hypot(b[0]-a[0],b[1]-a[1]); if(l<0.5||l>12) continue; segs.push([(a[0]+b[0])/2,(a[1]+b[1])/2,l,Math.atan2(b[0]-a[0],b[1]-a[1])]); }
      if(segs.length){ const g=track(new THREE.BoxGeometry(0.6,1,1)); g.translate(0,0.5,0); const im=new THREE.InstancedMesh(g,stoneM,segs.length); const dm=new THREE.Object3D();
        segs.forEach((s,i)=>{ dm.position.set(s[0],Y.hAt(s[0],s[1])-0.1,s[1]); dm.rotation.set(0,s[3],0); dm.scale.set(1,1,s[2]+0.3); dm.updateMatrix(); im.setMatrixAt(i,dm.matrix); }); im.castShadow=true; im.receiveShadow=true; scene.add(im); } } }
  if (c.id==='tb'){ const ac=new THREE.Mesh(track(new THREE.SphereGeometry(1,28,14,0,TAU,0,Math.PI/2)),track(new THREE.MeshStandardMaterial({color:new THREE.Color('#7f8d96'),roughness:1,fog:false})));
    ac.scale.set(320,170,240); ac.position.set(-1900,Y.sea-2,-1500); scene.add(ac);
    const [lx,lv]=Y.lay.lighthouse; const lz=-lv*Y.L; [[-14,10,4,3.2,2],[-20,4,3,5,1.6],[-8,16,6,2,1.4],[-24,12,2,2.4,2.4]].forEach(([dx,dz,w,h,dd])=>{ const m=new THREE.Mesh(track(new THREE.BoxGeometry(w,h,dd)),stoneM); m.geometry.translate(0,h/2,0); m.position.set(lx+dx,Y.hAt(lx+dx,lz+dz)-0.2,lz+dz); m.rotation.y=0.3; m.castShadow=true; scene.add(m); }); }
}


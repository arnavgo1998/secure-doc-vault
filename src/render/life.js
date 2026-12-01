// Living things: birds gliding overhead (gannets at Cape Kidnappers, gulls on the coast) and butterflies by the flowers.
import * as THREE from 'three';
import { clubLocal } from '../course/layout.js';
import { wingTexture } from './textures.js';
import { TAU } from '../lib/math.js';

export function buildLife(Y, scene, track){
  const c=Y.c, coastal=c.biome==='coast'||c.biome==='links', gannet=c.id==='ck';
  const col = gannet?'#f4f2ea': coastal?'#e9ecee':'#2e2b28';
  const bodyM=track(new THREE.MeshStandardMaterial({color:new THREE.Color(col),roughness:0.8,side:THREE.DoubleSide})), tipM=track(new THREE.MeshStandardMaterial({color:new THREE.Color(gannet?'#26221e':col),roughness:0.8,side:THREE.DoubleSide}));
  const span = gannet?1.3: coastal?1.1:0.6;
  const wingG=track(new THREE.BufferGeometry()); wingG.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0.25, 0,0,-0.2, span,0,-0.05],3)); wingG.computeVertexNormals();
  const tipG=track(new THREE.BufferGeometry()); tipG.setAttribute('position',new THREE.Float32BufferAttribute([span*0.7,0,0.02, span*0.7,0,-0.1, span,0,-0.05],3)); tipG.computeVertexNormals();
  const bodyG=track(new THREE.ConeGeometry(0.09,0.7,6)); bodyG.rotateX(-Math.PI/2);
  const flocks=[]; const nF = gannet?4:coastal?3:2; const mx=Y.green.x*0.5, mz=Y.green.z*0.5;
  for(let f=0;f<nF;f++){ const fl={ a:Math.random()*TAU, R:120+Math.random()*220, h:22+Math.random()*30, sp:(gannet?9:7)+Math.random()*4, dir:Math.random()<0.5?1:-1, cx:mx+(Math.random()-0.5)*120, cz:mz+(Math.random()-0.5)*160, birds:[] };
    const n = 3+Math.floor(Math.random()*(gannet?6:5));
    for(let i=0;i<n;i++){ const g=new THREE.Group(); const body=new THREE.Mesh(bodyG,bodyM); g.add(body);
      const L=new THREE.Group(), Rr=new THREE.Group(); const wl=new THREE.Mesh(wingG,bodyM), wr=new THREE.Mesh(wingG,bodyM); wr.scale.x=-1; L.add(wl); Rr.add(wr);
      if(gannet){ L.add(new THREE.Mesh(tipG,tipM)); const t2=new THREE.Mesh(tipG,tipM); t2.scale.x=-1; Rr.add(t2); }
      g.add(L); g.add(Rr); scene.add(g); fl.birds.push({g,L,R:Rr,off:[(i%2?1:-1)*Math.ceil(i/2)*2.2, Math.ceil(i/2)*2.6, (Math.random()-0.5)*1.5], ph:Math.random()*TAU}); }
    flocks.push(fl); }
  // butterflies around the clubhouse beds and flowers near the tee
  const bfs=[]; if (c.biome!=='links' && c.biome!=='coast' || c.id==='pb' || c.id==='cp'){
    const wG=track(new THREE.PlaneGeometry(0.11,0.11)); wG.translate(0.055,0,0); const cols=['#f4f1e6','#f2c94c','#e8792b','#9bb7e0'];
    for(let i=0;i<10;i++){ const m=track(new THREE.MeshStandardMaterial({map:track(wingTexture(cols[i%cols.length])),alphaTest:0.4,side:THREE.DoubleSide,roughness:0.7}));
      const g=new THREE.Group(), L=new THREE.Mesh(wG,m), R=new THREE.Mesh(wG,m); R.scale.x=-1; g.add(L); g.add(R); scene.add(g);
      const home = clubLocal(Y.club,(Math.random()-0.5)*Y.club.w,-Y.club.d/2-10);
      bfs.push({g,L,R,home,p:[home[0],0.8,home[1]],t:[home[0],1,home[1]],ph:Math.random()*TAU}); } }
  return {
    update(dt,t){
      for(const fl of flocks){ fl.a += fl.dir*fl.sp/fl.R*dt; const x=fl.cx+Math.cos(fl.a)*fl.R, z=fl.cz+Math.sin(fl.a)*fl.R, head=Math.atan2(-Math.sin(fl.a)*fl.dir, Math.cos(fl.a)*fl.dir);
        const glide = Math.sin(t*0.4+fl.R)>0.3;
        for(const b of fl.birds){ const ca=Math.cos(head), sa=Math.sin(head); b.g.position.set(x + b.off[0]*ca + b.off[1]*sa, fl.h + b.off[2] + Math.sin(t*0.7+b.ph)*0.8, z - b.off[0]*sa + b.off[1]*ca);
          b.g.rotation.set(0, head + Math.PI, 0); const flap = glide ? 0.12 : Math.sin(t*(gannet?5:7)+b.ph)*0.55; b.L.rotation.z=flap; b.R.rotation.z=-flap; } }
      for(const b of bfs){ const dx=b.t[0]-b.p[0], dy=b.t[1]-b.p[1], dz=b.t[2]-b.p[2], d=Math.hypot(dx,dy,dz);
        if(d<0.3){ b.t=[b.home[0]+(Math.random()-0.5)*8, Y.hAt(b.home[0],b.home[1])+0.4+Math.random()*1.4, b.home[1]+(Math.random()-0.5)*6]; }
        else { const s=Math.min(1.3*dt/d,1); b.p[0]+=dx*s; b.p[1]+=dy*s+Math.sin(t*9+b.ph)*0.01; b.p[2]+=dz*s; }
        b.g.position.set(b.p[0], Math.max(b.p[1], Y.hAt(b.p[0],b.p[2])+0.25), b.p[2]); b.g.rotation.y=Math.atan2(dx,dz); const fl=Math.sin(t*22+b.ph)*1.1; b.L.rotation.y=fl; b.R.rotation.y=-fl; }
    } };
}

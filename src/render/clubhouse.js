// Clubhouses in the architecture of each region, with flags, flower beds, benches and the tee sign.
import * as THREE from 'three';
import { canvasTexture } from './textures.js';
import { clubLocal } from '../course/layout.js';
import { emblem } from '../ui/keepsakes.js';
import { mulberry, hashStr, TAU } from '../lib/math.js';

const STYLES = {
  colonial:{wall:'#f2efe8', roof:'#59606a', trim:'#1f4d34', roofT:'gable', floors:2, veranda:1},
  shingle: {wall:'#8b8174', roof:'#4a4541', trim:'#f2efe8', roofT:'gable', floors:2, dormers:1},
  stone:   {wall:'#b9a887', roof:'#4b5562', trim:'#f2efe8', roofT:'gable', floors:2, chimneys:1, wing:1},
  whitewash:{wall:'#f1eee6', roof:'#3f454d', trim:'#2f3a44', roofT:'gable', floors:2, chimneys:1},
  tudor:   {wall:'#e6d9bb', roof:'#5a4638', trim:'#3a2a1e', roofT:'gable', floors:2, chimneys:1, wing:1},
  spanish: {wall:'#f3ede2', roof:'#b5582f', trim:'#5a3a26', roofT:'hip', floors:1, veranda:1},
  cabin:   {wall:'#7a5434', roof:'#3d5a3a', trim:'#e8dcc0', roofT:'gable', floors:1, veranda:1},
  brick:   {wall:'#9a4a32', roof:'#a8512f', trim:'#f2efe8', roofT:'hip', floors:1, veranda:1},
  lodge:   {wall:'#4a3a2c', roof:'#6e7276', trim:'#d9cdb4', roofT:'gable', floors:1, veranda:1},
};
function wallTexture(style, st, floors, cols){
  const cv=document.createElement('canvas'); cv.width=1024; cv.height=floors*192; const x=cv.getContext('2d'), W=cv.width, H=cv.height;
  x.fillStyle=st.wall; x.fillRect(0,0,W,H);
  const r=mulberry(hashStr(style));
  if (style==='colonial'||style==='whitewash'||style==='spanish'){ for(let i=0;i<9000;i++){ x.fillStyle=r()<0.5?'rgba(0,0,0,.035)':'rgba(255,255,255,.05)'; x.fillRect(r()*W,r()*H,2,2);} if(style==='colonial'){ x.strokeStyle='rgba(0,0,0,.09)'; for(let y=6;y<H;y+=12){ x.beginPath(); x.moveTo(0,y); x.lineTo(W,y); x.stroke(); } } }
  if (style==='stone'){ for(let y=0;y<H;y+=22){ let xx=(y/22)%2?-20:0; while(xx<W){ const bw=34+r()*40; x.fillStyle=`hsl(${36+r()*8},${22+r()*10}%,${58+r()*12}%)`; x.fillRect(xx+1,y+1,bw-2,20); xx+=bw; } } }
  if (style==='brick'){ for(let y=0;y<H;y+=12){ for(let xx=(y/12)%2?-14:0; xx<W; xx+=28){ x.fillStyle=`hsl(${10+r()*8},${45+r()*10}%,${32+r()*8}%)`; x.fillRect(xx+1,y+1,26,10); } } }
  if (style==='shingle'){ for(let y=0;y<H;y+=10){ for(let xx=(y/10)%2?-8:0; xx<W; xx+=16){ x.fillStyle=`hsl(30,${8+r()*8}%,${44+r()*10}%)`; x.fillRect(xx+1,y,14,9); } } }
  if (style==='cabin'){ for(let y=0;y<H;y+=16){ const g=x.createLinearGradient(0,y,0,y+16); g.addColorStop(0,'#8d6440'); g.addColorStop(0.5,'#6f4c2e'); g.addColorStop(1,'#4c321c'); x.fillStyle=g; x.fillRect(0,y,W,16); } }
  if (style==='lodge'){ for(let xx=0;xx<W;xx+=14){ x.fillStyle=`hsl(28,${20+r()*8}%,${20+r()*8}%)`; x.fillRect(xx,0,12,H); } }
  if (style==='tudor'){ x.fillStyle='#3a2a1e'; for(let f=0;f<floors;f++){ const y0=f*192; x.fillRect(0,y0,W,10); for(let xx=0;xx<W;xx+=86){ x.fillRect(xx,y0,10,192); x.save(); x.lineWidth=8; x.strokeStyle='#3a2a1e'; x.beginPath(); x.moveTo(xx+10,y0+192); x.lineTo(xx+48,y0+110); x.moveTo(xx+86,y0+192); x.lineTo(xx+48,y0+110); x.stroke(); x.restore(); } } }
  // windows and door
  for(let f=0;f<floors;f++) for(let i=0;i<cols;i++){
    const cw=W/cols, wx=i*cw+cw*0.3, ww=cw*0.4, wy=f*192+52, wh=104;
    const door = f===floors-1 && i===Math.floor(cols/2);
    if (door){ x.fillStyle=st.trim; x.fillRect(wx-8,wy-8,ww+16,wh+48); x.fillStyle='#2a221c'; x.fillRect(wx,wy,ww,wh+40); x.fillStyle='#d8b45a'; x.beginPath(); x.arc(wx+ww-10,wy+wh/2+20,4,0,TAU); x.fill(); continue; }
    if (style==='spanish'){ x.fillStyle='#2d3238'; x.beginPath(); x.moveTo(wx,wy+wh); x.lineTo(wx,wy+ww/2); x.arc(wx+ww/2,wy+ww/2,ww/2,Math.PI,0); x.lineTo(wx+ww,wy+wh); x.fill(); continue; }
    x.fillStyle=st.trim==='#1f4d34'?'#f8f6f0':st.trim; x.fillRect(wx-6,wy-6,ww+12,wh+12);
    const g=x.createLinearGradient(wx,wy,wx+ww,wy+wh); g.addColorStop(0,'#5b6b78'); g.addColorStop(0.5,'#2b333b'); g.addColorStop(1,'#46525c'); x.fillStyle=g; x.fillRect(wx,wy,ww,wh);
    x.fillStyle=st.trim==='#1f4d34'?'#f8f6f0':st.trim; x.fillRect(wx+ww/2-3,wy,6,wh); x.fillRect(wx,wy+wh/2-3,ww,6);
    if (style==='colonial'){ x.fillStyle=st.trim; x.fillRect(wx-30,wy-4,20,wh+8); x.fillRect(wx+ww+10,wy-4,20,wh+8); }
    x.fillStyle='rgba(255,236,190,.18)'; x.fillRect(wx,wy,ww/2-3,wh/2-3);
  }
  const t=canvasTexture(cv); t.anisotropy=8; return t;
}
function gableRoofGeo(w,d,rh,o){
  const x0=-w/2-o, x1=w/2+o, z0=-d/2-o, z1=d/2+o;
  const v=[x0,0,z0, x1,rh,0, x1,0,z0,  x0,0,z0, x0,rh,0, x1,rh,0,   x1,0,z1, x0,rh,0, x0,0,z1,  x1,0,z1, x1,rh,0, x0,rh,0,
           x0+o,0,z1-o, x0+o,rh,0, x0+o,0,z0+o,   x1-o,0,z0+o, x1-o,rh,0, x1-o,0,z1-o];
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.computeVertexNormals(); return g;
}
function hipRoofGeo(w,d,rh,o){ const g=new THREE.ConeGeometry(1,1,4,1); g.rotateY(Math.PI/4); g.translate(0,0.5,0); g.scale((w+2*o)/1.414,rh,(d+2*o)/1.414); return g; }

export function buildClubhouse(Y, scene, track){
  const c=Y.c, cu=c.cu, st={...STYLES[cu.style]}; if (cu.redRoof) st.roof='#a8432f';
  const club=Y.club, w=club.w, d=club.d, fh=4.2, H=st.floors*fh, grp=new THREE.Group();
  const wallT=track(wallTexture(cu.style, st, st.floors, 8)), sideT=track(wallTexture(cu.style, st, st.floors, 3));
  const wallM=track(new THREE.MeshStandardMaterial({map:wallT, roughness:0.88})), sideM=track(new THREE.MeshStandardMaterial({map:sideT, roughness:0.88}));
  const plainM=track(new THREE.MeshStandardMaterial({color:new THREE.Color(st.wall), roughness:0.9})), roofM=track(new THREE.MeshStandardMaterial({color:new THREE.Color(st.roof), roughness:0.75, side:THREE.DoubleSide}));
  const trimM=track(new THREE.MeshStandardMaterial({color:new THREE.Color(st.trim==='#1f4d34'?'#f8f6f0':st.trim), roughness:0.6}));
  const box=(bw,bh,bd,mats)=>{ const g=track(new THREE.BoxGeometry(bw,bh,bd)); g.translate(0,bh/2,0); const m=new THREE.Mesh(g,mats); m.castShadow=true; m.receiveShadow=true; return m; };
  const main=box(w,H,d,[sideM,sideM,plainM,plainM,wallM,wallM]); grp.add(main);
  const roofG=track(st.roofT==='hip'?hipRoofGeo(w,d,st.floors===1?4:5,1.2):gableRoofGeo(w,d,st.floors===1?4.2:5.2,1.2)); const roof=new THREE.Mesh(roofG,roofM); roof.position.y=H; roof.castShadow=true; grp.add(roof);
  // base plinth
  const plinth=box(w+0.8,0.6,d+0.8,trimM); plinth.position.y=-0.3; grp.add(plinth);
  if (st.wing){ const wing=box(11,H-1.4,d+7,[sideM,sideM,plainM,plainM,sideM,sideM]); wing.position.set(w/2+5.5,0,1); grp.add(wing);
    const wr=new THREE.Mesh(track(gableRoofGeo(d+7,11,4,0.8)),roofM); wr.rotation.y=Math.PI/2; wr.position.set(w/2+5.5,H-1.4,1); wr.castShadow=true; grp.add(wr); }
  if (st.chimneys){ for(const cx of [-w/2+2.5, w/2-2.5]){ const ch=box(1.4,4.2,1.4,track(new THREE.MeshStandardMaterial({color:new THREE.Color(cu.style==='whitewash'?'#e8e4da':'#9c8a6c'),roughness:0.9}))); ch.position.set(cx,H+1.5,0); grp.add(ch); } }
  if (st.veranda){ const vz=-d/2-3; const colG=track(new THREE.CylinderGeometry(0.2,0.24,fh,10)); colG.translate(0,fh/2,0);
    for(let x=-w/2+1;x<=w/2-1;x+=3.4){ const col=new THREE.Mesh(colG,trimM); col.position.set(x,0,vz); col.castShadow=true; grp.add(col); }
    const slab=box(w+1,0.35,3.6,roofM); slab.position.set(0,fh,vz+1.4); grp.add(slab);
    const deck=box(w+1,0.4,3.6,track(new THREE.MeshStandardMaterial({color:new THREE.Color('#8a7258'),roughness:0.85}))); deck.position.set(0,-0.2,vz+1.4); grp.add(deck); }
  if (st.dormers){ for(const x of [-9,0,9]){ const dm=box(3,2.2,3,[plainM,plainM,plainM,plainM,wallM,wallM]); dm.position.set(x,H+0.4,-d/2+2.2); grp.add(dm);
      const dr=new THREE.Mesh(track(gableRoofGeo(3,3,1.4,0.3)),roofM); dr.rotation.y=Math.PI/2; dr.position.set(x,H+2.6,-d/2+2.2); grp.add(dr); } }
  if (cu.cupola){ const cp=box(3.4,2.6,3.4,trimM); cp.position.set(0,H+4.2,0); grp.add(cp); const cr=new THREE.Mesh(track(hipRoofGeo(3.4,3.4,2.2,0.3)),roofM); cr.position.set(0,H+6.8,0); grp.add(cr);
    const vane=box(0.08,1.4,0.08,trimM); vane.position.set(0,H+9,0); grp.add(vane); }
  const [gx,gz]=[club.x,club.z]; grp.position.set(gx, Y.hAt(gx,gz)+0.3, gz); grp.rotation.y=club.rot; scene.add(grp);
  // flagpoles in front
  const flags=[];
  const poleG=track(new THREE.CylinderGeometry(0.06,0.09,10,8)); poleG.translate(0,5,0); const poleM=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#f4f4f0'),roughness:0.4,metalness:0.3}));
  const flagKinds=[cu.flag==='club'?'tour':cu.flag, 'club'];
  [-1,1].forEach((sd,i)=>{ const [px,pz]=clubLocal(club, sd*(w/2+7), -d/2-13); const pole=new THREE.Mesh(poleG,poleM); pole.position.set(px,Y.hAt(px,pz),pz); pole.castShadow=true; scene.add(pole);
    const fg=track(new THREE.PlaneGeometry(2.1,1.4,14,5)); fg.translate(1.05,0,0); const ft=track(canvasTexture(flagCanvas(flagKinds[i], c)));
    const fm=new THREE.Mesh(fg,track(new THREE.MeshStandardMaterial({map:ft,side:THREE.DoubleSide,roughness:0.85}))); fm.position.set(px,Y.hAt(px,pz)+9.2,pz); fm.castShadow=true; fm.userData.base=Float32Array.from(fg.attributes.position.array); fm.userData.big=1; scene.add(fm); flags.push(fm); });
  // benches and tee sign
  const wood=track(new THREE.MeshStandardMaterial({color:new THREE.Color('#6b4a2e'),roughness:0.85}));
  const bench=(x,z,ry)=>{ const b=new THREE.Group(); const seat=box(2,0.12,0.6,wood); seat.position.y=0.5; b.add(seat); const back=box(2,0.5,0.1,wood); back.position.set(0,0.6,0.3); b.add(back);
    for(const lx of [-0.85,0.85]){ const l=box(0.1,0.5,0.55,wood); l.position.set(lx,0,0); b.add(l);} b.position.set(x,Y.hAt(x,z),z); b.rotation.y=ry; scene.add(b); };
  bench(Y.tee[0]+10,4,Math.PI); const [b1x,b1z]=clubLocal(club,-8,-d/2-6); bench(b1x,b1z,club.rot+Math.PI); const [b2x,b2z]=clubLocal(club,8,-d/2-6); bench(b2x,b2z,club.rot+Math.PI);
  const sc=document.createElement('canvas'); sc.width=512; sc.height=320; const sx=sc.getContext('2d'); sx.fillStyle='#3c2a1a'; sx.fillRect(0,0,512,320); sx.fillStyle='#e9dfc6'; sx.fillRect(14,14,484,292);
  sx.fillStyle=c.col[0]; sx.textAlign='center'; sx.font='800 120px "Big Shoulders Display", sans-serif'; sx.fillText(String(c.hole),256,140);
  sx.font='700 40px "Cinzel", serif'; sx.fillText((c.hn||c.short).toUpperCase(),256,200); sx.font='600 36px "Instrument Sans", sans-serif'; sx.fillText(`PAR ${c.par} · ${c.yds} YARDS`,256,262);
  const sign=new THREE.Group(); const post=box(0.14,1.3,0.14,wood); sign.add(post); const board=new THREE.Mesh(track(new THREE.PlaneGeometry(1.6,1.0)),track(new THREE.MeshStandardMaterial({map:track(canvasTexture(sc)),roughness:0.8})));
  board.position.set(0,1.5,0.08); board.castShadow=true; sign.add(board); const bb=box(1.7,1.1,0.12,wood); bb.position.set(0,0.95,0); sign.add(bb);
  const sgx=Y.tee[0]-8, sgz=1.5; sign.position.set(sgx,Y.hAt(sgx,sgz),sgz); sign.rotation.y=0.35; scene.add(sign);
  return flags;
}
function flagCanvas(kind, c){
  const cv=document.createElement('canvas'); cv.width=300; cv.height=200; const x=cv.getContext('2d');
  if (kind==='us'){ for(let i=0;i<13;i++){ x.fillStyle=i%2?'#ffffff':'#b22234'; x.fillRect(0,i*200/13,300,200/13+1); } x.fillStyle='#3c3b6e'; x.fillRect(0,0,124,108); x.fillStyle='#fff'; for(let j=0;j<5;j++) for(let i=0;i<6;i++){ x.beginPath(); x.arc(12+i*20+(j%2)*10,12+j*20,3.2,0,TAU); x.fill(); } }
  else if (kind==='scot'){ x.fillStyle='#005eb8'; x.fillRect(0,0,300,200); x.strokeStyle='#fff'; x.lineWidth=34; x.beginPath(); x.moveTo(0,0); x.lineTo(300,200); x.moveTo(300,0); x.lineTo(0,200); x.stroke(); }
  else if (kind==='ie'){ x.fillStyle='#169b62'; x.fillRect(0,0,100,200); x.fillStyle='#fff'; x.fillRect(100,0,100,200); x.fillStyle='#ff883e'; x.fillRect(200,0,100,200); }
  else if (kind==='tour'){ x.fillStyle='#1d4a2f'; x.fillRect(0,0,300,200); emblem(x,'flagpin',150,100,1.4,'#f2cc4c',null); }
  else { x.fillStyle=c.col[0]; x.fillRect(0,0,300,200); x.fillStyle=c.col[1]; x.fillRect(0,170,300,30); emblem(x,c.em,150,88,1.25,c.col[1],c.col[0]); }
  return cv;
}


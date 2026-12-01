// Keepsakes and the certificate, drawn on canvas: pin flags, enamel ball markers, signed scorecards, bag tags, display balls.
import { TIERS, tierOf, scoreName, fmtToPar } from '../data/tiers.js';
export const KS_LABEL = { flag:'Pin flag', marker:'Ball marker', scorecard:'Signed scorecard', tag:'Bag tag', ball:'Display ball' };
const F_DISPLAY = '"Big Shoulders Display", "Arial Narrow", sans-serif';
const F_ENGRAVE = '"Cinzel", Georgia, serif';
const F_HAND = '"Caveat", "Comic Sans MS", cursive';
const F_BODY = '"Instrument Sans", system-ui, sans-serif';

function metal(ctx, x0, y0, x1, y1, tier){
  const m = TIERS[tier].m, g = ctx.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,m[0]); g.addColorStop(0.32,m[1]); g.addColorStop(0.55,m[2]); g.addColorStop(0.8,m[1]); g.addColorStop(1,m[3]);
  return g;
}
function shade(hex, amt){ // amt -1..1
  const n = parseInt(hex.slice(1),16); let r=n>>16, g=(n>>8)&255, b=n&255;
  const t = amt<0?0:255, p=Math.abs(amt);
  r=Math.round((t-r)*p+r); g=Math.round((t-g)*p+g); b=Math.round((t-b)*p+b);
  return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);
}
function spaced(ctx, text, x, y, sp){ // letter-spaced centred text
  const chars=[...text]; const w = chars.reduce((a,c)=>a+ctx.measureText(c).width,0) + sp*(chars.length-1);
  let cx = x - w/2; const al = ctx.textAlign; ctx.textAlign='left';
  for (const c of chars){ ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sp; }
  ctx.textAlign = al; return w;
}
function fitFont(ctx, text, family, weight, size, maxW, sp=0){
  let s=size; do { ctx.font = `${weight} ${s}px ${family}`; const w=ctx.measureText(text).width + sp*text.length; if (w<=maxW) break; s-=1; } while(s>8);
  return s;
}
function arcText(ctx, text, cx, cy, r, top, sp=0){
  const chars=[...text]; const ws = chars.map(c=>ctx.measureText(c).width + sp);
  const total = ws.reduce((a,b)=>a+b,0) - sp;
  let a = top ? -Math.PI/2 - total/(2*r) : Math.PI/2 + total/(2*r);
  ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle';
  chars.forEach((c,i)=>{
    const half = (ws[i]-sp)/2/r;
    a += top ? half : -half;
    ctx.save(); ctx.translate(cx + r*Math.cos(a), cy + r*Math.sin(a)); ctx.rotate(top ? a+Math.PI/2 : a-Math.PI/2);
    ctx.fillText(c,0,0); ctx.restore();
    a += top ? half + sp/r : -(half + sp/r);
  });
  ctx.restore();
}

// Emblems: designed in a 100-unit box centred on 0,0
export function emblem(ctx, name, cx, cy, s, fill, bg){
  ctx.save(); ctx.translate(cx,cy); ctx.scale(s,s); ctx.fillStyle=fill; ctx.strokeStyle=fill; ctx.lineCap='round'; ctx.lineJoin='round';
  const P = (pts)=>{ ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.fill(); };
  const E = (x,y,rx,ry,r=0)=>{ ctx.beginPath(); ctx.ellipse(x,y,rx,ry,r,0,Math.PI*2); ctx.fill(); };
  const L = (pts,w)=>{ ctx.lineWidth=w; ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.stroke(); };
  switch(name){
    case 'pine':
      ctx.fillRect(-4,30,8,18); P([[0,-48],[-20,-14],[20,-14]]); P([[0,-30],[-28,8],[28,8]]); P([[0,-10],[-36,32],[36,32]]); break;
    case 'cypress':
      ctx.lineWidth=7; ctx.beginPath(); ctx.moveTo(-6,46); ctx.quadraticCurveTo(-8,18,8,-2); ctx.stroke();
      ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(0,14); ctx.quadraticCurveTo(-20,6,-30,-6); ctx.stroke();
      E(-8,-14,38,10,-0.12); E(18,-26,26,8,-0.1); E(-28,-4,18,7,-0.2); E(26,-10,18,6,0); break;
    case 'bell':
      ctx.beginPath(); ctx.moveTo(-34,26); ctx.quadraticCurveTo(-26,20,-24,-4); ctx.bezierCurveTo(-22,-40,22,-40,24,-4); ctx.quadraticCurveTo(26,20,34,26); ctx.closePath(); ctx.fill();
      ctx.fillRect(-36,24,72,7); E(0,38,7,7); ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,-38,7,0,Math.PI*2); ctx.stroke(); break;
    case 'bridge':
      ctx.beginPath(); ctx.moveTo(-50,18); ctx.lineTo(-50,0); ctx.quadraticCurveTo(0,-30,50,0); ctx.lineTo(50,18); ctx.lineTo(24,18); ctx.arc(0,18,24,0,Math.PI,true); ctx.closePath(); ctx.fill();
      L([[-50,-4],[-50,-10]],5); L([[50,-4],[50,-10]],5); ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(-50,-8); ctx.quadraticCurveTo(0,-38,50,-8); ctx.stroke();
      L([[-44,32],[-24,30],[-6,33],[12,30],[30,33],[46,31]],4); L([[-30,42],[-10,40],[10,43],[30,41]],4); break;
    case 'flagpin':
      L([[-8,-46],[-8,40]],5); P([[-8,-46],[32,-32],[-8,-18]]); ctx.beginPath(); ctx.ellipse(-8,42,22,6,0,0,Math.PI*2); ctx.lineWidth=4; ctx.stroke(); break;
    case 'windmill':
      P([[-16,46],[16,46],[10,-6],[-10,-6]]); P([[-13,-6],[13,-6],[0,-20]]);
      ctx.save(); ctx.translate(0,-14); for(let i=0;i<4;i++){ ctx.rotate(Math.PI/2); ctx.fillRect(-4,2,8,38); } ctx.restore();
      if (bg){ ctx.fillStyle=bg; ctx.fillRect(-4,24,8,14); } break;
    case 'mountain':
      P([[-50,36],[-22,-18],[-8,2],[14,-38],[50,36]]); if(bg){ ctx.fillStyle=bg; P([[14,-38],[4,-20],[10,-24],[16,-18],[22,-24]]); P([[-22,-18],[-30,-4],[-22,-8],[-16,-6]]); } break;
    case 'leaf':
      ctx.beginPath(); ctx.moveTo(-36,40); ctx.bezierCurveTo(-40,-10,10,-46,40,-44); ctx.bezierCurveTo(36,-10,0,34,-36,40); ctx.fill();
      if(bg){ ctx.strokeStyle=bg; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(-34,38); ctx.quadraticCurveTo(0,0,36,-40); ctx.stroke(); } break;
    case 'pew':
      ctx.fillRect(-30,0,60,44); P([[-36,2],[0,-22],[36,2]]); ctx.fillRect(-7,-44,14,26); P([[-9,-44],[0,-58],[9,-44]]);
      if(bg){ ctx.fillStyle=bg; ctx.beginPath(); ctx.arc(0,30,9,Math.PI,0); ctx.lineTo(9,44); ctx.lineTo(-9,44); ctx.fill(); ctx.fillRect(-20,14,8,12); ctx.fillRect(12,14,8,12);} break;
    case 'wave':
      ctx.beginPath(); ctx.moveTo(-50,40); ctx.bezierCurveTo(-46,-10,-6,-46,30,-30); ctx.bezierCurveTo(10,-30,0,-14,10,-2); ctx.bezierCurveTo(18,6,30,0,34,-8); ctx.bezierCurveTo(40,10,30,30,50,40); ctx.closePath(); ctx.fill(); break;
    case 'thistle':
      L([[0,46],[0,0]],5); ctx.beginPath(); ctx.moveTo(0,28); ctx.quadraticCurveTo(-30,26,-34,8); ctx.quadraticCurveTo(-16,16,0,22); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0,20); ctx.quadraticCurveTo(30,18,34,0); ctx.quadraticCurveTo(16,10,0,14); ctx.fill();
      E(0,-4,15,13); for(let i=-3;i<=3;i++) L([[i*3,-14],[i*9,-44+Math.abs(i)*3]],3.5); break;
    case 'basket':
      L([[0,-50],[0,46]],5); ctx.beginPath(); ctx.moveTo(-18,-40); ctx.lineTo(18,-40); ctx.lineTo(14,-8); ctx.lineTo(-14,-8); ctx.closePath(); ctx.fill();
      if(bg){ ctx.strokeStyle=bg; ctx.lineWidth=2; for(let y=-34;y<-8;y+=7) L([[-17,y],[17,y]],2); for(let x=-12;x<=12;x+=8) L([[x,-40],[x*0.8,-8]],2);} break;
    case 'fox':
      P([[-34,-40],[-14,-14],[14,-14],[34,-40],[30,0],[0,40],[-30,0]]);
      if(bg){ ctx.fillStyle=bg; E(-12,-2,4,3,0.4); E(12,-2,4,3,-0.4); P([[-6,30],[6,30],[0,38]]); } break;
    case 'castle':
      ctx.fillRect(-44,0,88,40); for(let x=-44;x<44;x+=16) ctx.fillRect(x,-8,9,10);
      ctx.fillRect(-14,-30,28,32); for(let x=-14;x<14;x+=10) ctx.fillRect(x,-38,6,10);
      if(bg){ ctx.fillStyle=bg; ctx.beginPath(); ctx.arc(0,40,9,Math.PI,0); ctx.fill(); ctx.fillRect(-3,-22,6,10); } break;
    case 'dune':
      ctx.beginPath(); ctx.moveTo(-50,40); ctx.quadraticCurveTo(-24,-4,4,20); ctx.quadraticCurveTo(26,-14,50,10); ctx.lineTo(50,40); ctx.closePath(); ctx.fill();
      for(let i=0;i<6;i++){ const x=-30+i*6; L([[x,0+Math.abs(i-2.5)*2],[x-6+i*2.4,-32+Math.abs(i-2.5)*4]],3); } break;
    case 'heath':
      ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(-6,46); ctx.quadraticCurveTo(-2,0,18,-44); ctx.stroke();
      for(let i=0;i<7;i++){ const t=i/7, x=-4+t*20, y=30-t*72; E(x-10,y,6,5,0.3); E(x+9,y-5,5,4,-0.3); } break;
    case 'burn':
      for(let k=0;k<3;k++){ ctx.lineWidth=5; ctx.beginPath(); for(let x=-48;x<=48;x+=4){ const y=10+k*14+Math.sin(x/9)*5; x===-48?ctx.moveTo(x,y):ctx.lineTo(x,y);} ctx.stroke(); }
      ctx.fillRect(-26,-12,52,6); L([[-22,-12],[-22,4]],4); L([[22,-12],[22,4]],4); L([[-26,-24],[26,-24]],3); L([[-22,-24],[-22,-12]],3); L([[22,-24],[22,-12]],3); break;
    case 'cliff':
      P([[-50,40],[-50,-30],[-20,-34],[-8,-20],[4,-22],[10,40]]);
      for(let k=0;k<2;k++) L([[14,20+k*12],[24,16+k*12],[34,20+k*12],[44,16+k*12]],4);
      ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(14,-34); ctx.quadraticCurveTo(22,-42,28,-34); ctx.quadraticCurveTo(34,-42,42,-34); ctx.stroke(); break;
    case 'lighthouse':
      P([[-14,46],[14,46],[9,-22],[-9,-22]]); ctx.fillRect(-12,-34,24,12); P([[-12,-34],[0,-46],[12,-34]]);
      if(bg){ ctx.fillStyle=bg; P([[-12,22],[12,22],[11,12],[-11,12]]); P([[-10,-2],[10,-2],[9,-10],[-9,-10]]); ctx.fillRect(-6,-32,12,8); }
      ctx.lineWidth=3; L([[-18,-30],[-44,-38]],3); L([[18,-30],[44,-38]],3); L([[-18,-26],[-44,-20]],3); L([[18,-26],[44,-20]],3); break;
    case 'gull':
      ctx.beginPath(); ctx.moveTo(-50,-4); ctx.quadraticCurveTo(-26,-30,-2,4); ctx.quadraticCurveTo(26,-30,50,-4); ctx.quadraticCurveTo(26,-14,0,14); ctx.quadraticCurveTo(-26,-14,-50,-4); ctx.fill();
      P([[-2,4],[2,4],[4,30],[0,36],[-4,30]]); break;
  }
  ctx.restore();
}

function noiseFill(ctx, x, y, w, h, n, colA, colB, size=2){
  for(let i=0;i<n;i++){ ctx.fillStyle = Math.random()<0.5?colA:colB; ctx.fillRect(x+Math.random()*w, y+Math.random()*h, size*Math.random()+0.5, size*Math.random()+0.5); }
}
function holeLine(c){ return `No. ${c.hole}${c.hn?' · '+c.hn.toUpperCase():''}`; }
function scoreGlyph(ctx, x, y, strokes, par, col){
  const d = strokes-par; ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=2.4;
  if (d<=-1){ ctx.beginPath(); ctx.arc(x,y,24,0,Math.PI*2); ctx.stroke(); }
  if (d<=-2){ ctx.beginPath(); ctx.arc(x,y,30,0,Math.PI*2); ctx.stroke(); }
  if (d>=1){ ctx.strokeRect(x-22,y-22,44,44); }
  if (d>=2){ ctx.strokeRect(x-28,y-28,56,56); }
  ctx.restore();
}

export function drawKeepsake(canvas, c, tier, strokes, opts={}){
  const ctx = canvas.getContext('2d'); const S = canvas.width/600;
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.setTransform(S,0,0,S,0,0);
  const T = TIERS[tier]; const date = opts.date || new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const sname = strokes!=null ? scoreName(strokes,c.par) : '';
  ({flag:kFlag, marker:kMarker, scorecard:kCard, tag:kTag, ball:kBall})[c.ks](ctx,c,tier,T,strokes,sname,date);
  if (opts.silhouette){ ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='source-in'; ctx.fillStyle=opts.silhouette; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.globalCompositeOperation='source-over'; }
}

function kFlag(ctx,c,tier,T,strokes,sname,date){
  const fab = c.flag==='#ffffff' ? '#f3f1ea' : c.flag;
  const wave = x => Math.sin((x-110)*0.016+0.4)*14;
  // pole
  let g = metal(ctx,92,0,112,0,tier); ctx.fillStyle=g; ctx.fillRect(92,96,14,470);
  ctx.fillStyle='rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(99,566,40,7,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(99,92,10,0,Math.PI*2); ctx.fill();
  // flag shape
  const path = new Path2D(); path.moveTo(106,130+wave(106));
  for(let x=106;x<=530;x+=6) path.lineTo(x,130+wave(x));
  for(let x=530;x>=106;x-=6) path.lineTo(x,420+wave(x)*0.8);
  path.closePath();
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.35)'; ctx.shadowBlur=24; ctx.shadowOffsetY=12; ctx.fillStyle=fab; ctx.fill(path); ctx.restore();
  ctx.save(); ctx.clip(path);
  // folds
  for(let x=106;x<530;x+=2){ const s=Math.cos((x-110)*0.016+0.4); ctx.fillStyle = s>0?`rgba(255,255,255,${s*0.16})`:`rgba(0,0,0,${-s*0.16})`; ctx.fillRect(x,100,2,360); }
  // weave
  ctx.globalAlpha=0.06; ctx.strokeStyle='#000'; ctx.lineWidth=1;
  for(let y=100;y<470;y+=3){ ctx.beginPath(); ctx.moveTo(100,y); ctx.lineTo(540,y); ctx.stroke(); }
  ctx.globalAlpha=1;
  // hem
  ctx.fillStyle='rgba(0,0,0,.14)'; ctx.fillRect(106,100,26,380);
  const ink = c.flag==='#ffffff' || c.flag==='#f2cc3c' || c.flag==='#e6c84a' ? c.col[0] : '#ffffff';
  ctx.translate(0,0);
  // embroidery
  const cx=330, wy = y=>y+wave(cx)*0.9;
  ctx.shadowColor='rgba(0,0,0,.35)'; ctx.shadowBlur=2; ctx.shadowOffsetY=1.5;
  emblem(ctx,c.em,cx,wy(222),1.05,ink,fab);
  ctx.fillStyle=ink; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  fitFont(ctx,c.short,F_DISPLAY,800,52,360,4); spaced(ctx,c.short,cx,wy(330),4);
  fitFont(ctx,holeLine(c),F_DISPLAY,600,24,340,3); spaced(ctx,holeLine(c),cx,wy(366),3);
  ctx.shadowBlur=0; ctx.shadowOffsetY=0;
  // metallic thread border
  ctx.setLineDash([7,5]); ctx.lineWidth=3; ctx.strokeStyle=metal(ctx,140,0,520,0,tier);
  ctx.beginPath(); for(let x=146;x<=514;x+=6) { const y=146+wave(x); x===146?ctx.moveTo(x,y):ctx.lineTo(x,y);} ctx.stroke();
  ctx.beginPath(); for(let x=146;x<=514;x+=6) { const y=402+wave(x)*0.8; x===146?ctx.moveTo(x,y):ctx.lineTo(x,y);} ctx.stroke();
  ctx.setLineDash([]); ctx.restore();
  // grommets
  for (const y of [150,394]){ ctx.fillStyle=metal(ctx,110,y-10,130,y+10,tier); ctx.beginPath(); ctx.arc(119,y+wave(119),9,0,Math.PI*2); ctx.fill(); ctx.fillStyle='rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(119,y+wave(119),4,0,Math.PI*2); ctx.fill(); }
  // swing tag with score
  if (strokes!=null){
    ctx.save(); ctx.translate(486,456); ctx.rotate(0.12);
    ctx.fillStyle=metal(ctx,-60,-30,60,30,tier); ctx.shadowColor='rgba(0,0,0,.3)'; ctx.shadowBlur=10; ctx.shadowOffsetY=4;
    ctx.beginPath(); ctx.roundRect(-70,-30,140,60,10); ctx.fill(); ctx.shadowBlur=0; ctx.shadowOffsetY=0;
    ctx.fillStyle=T.ink; ctx.textAlign='center'; ctx.font=`700 13px ${F_ENGRAVE}`; ctx.fillText(T.name.toUpperCase(),0,-8);
    ctx.font=`600 15px ${F_ENGRAVE}`; ctx.fillText(`${strokes} · ${sname}`,0,14); ctx.restore();
  }
}

function kMarker(ctx,c,tier,T,strokes,sname){
  const cx=300, cy=292, R=212;
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=30; ctx.shadowOffsetY=16;
  ctx.fillStyle=metal(ctx,cx-R,cy-R,cx+R,cy+R,tier); ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.fill(); ctx.restore();
  // milled edge
  ctx.save(); ctx.strokeStyle='rgba(0,0,0,.18)'; ctx.lineWidth=1.4;
  for(let a=0;a<Math.PI*2;a+=Math.PI/120){ ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*(R-1),cy+Math.sin(a)*(R-1)); ctx.lineTo(cx+Math.cos(a)*(R-7),cy+Math.sin(a)*(R-7)); ctx.stroke(); }
  ctx.restore();
  // enamel
  const e = ctx.createRadialGradient(cx-60,cy-80,20,cx,cy,R);
  e.addColorStop(0,shade(c.col[0],0.18)); e.addColorStop(1,shade(c.col[0],-0.2));
  ctx.fillStyle=e; ctx.beginPath(); ctx.arc(cx,cy,R-22,0,Math.PI*2); ctx.fill();
  ctx.lineWidth=5; ctx.strokeStyle=metal(ctx,cx-R,cy,cx+R,cy,tier); ctx.beginPath(); ctx.arc(cx,cy,R-66,0,Math.PI*2); ctx.stroke();
  ctx.lineWidth=2; ctx.beginPath(); ctx.arc(cx,cy,R-24,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle=metal(ctx,cx-R,cy-R,cx+R,cy+R,tier);
  ctx.font=`700 27px ${F_ENGRAVE}`; arcText(ctx,c.short,cx,cy,R-44,true,3);
  ctx.font=`600 20px ${F_ENGRAVE}`; arcText(ctx,`No.${c.hole} · PAR ${c.par} · ${c.yds} YDS`,cx,cy,R-44,false,2);
  for (const a of [Math.PI, 0]){ ctx.beginPath(); ctx.arc(cx+Math.cos(a)*(R-44),cy,5,0,Math.PI*2); ctx.fill(); }
  // raised emblem
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=4; ctx.shadowOffsetY=3;
  emblem(ctx,c.em,cx,cy-14,1.35,metal(ctx,cx-80,cy-90,cx+80,cy+70,tier),shade(c.col[0],0.05));
  ctx.restore();
  if (c.hn){ ctx.fillStyle=metal(ctx,cx-90,0,cx+90,0,tier); ctx.textAlign='center'; fitFont(ctx,c.hn.toUpperCase(),F_ENGRAVE,700,18,190,2); spaced(ctx,c.hn.toUpperCase(),cx,cy+92,2); }
  // gloss
  const gl = ctx.createLinearGradient(cx-R,cy-R,cx,cy); gl.addColorStop(0,'rgba(255,255,255,.28)'); gl.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gl; ctx.beginPath(); ctx.ellipse(cx-50,cy-70,150,90,-0.6,0,Math.PI*2); ctx.fill();
}

function kCard(ctx,c,tier,T,strokes,sname,date){
  ctx.save(); ctx.translate(300,300); ctx.rotate(-0.045);
  const w=480, h=330, x=-w/2, y=-h/2;
  ctx.shadowColor='rgba(0,0,0,.35)'; ctx.shadowBlur=26; ctx.shadowOffsetY=14;
  ctx.fillStyle='#f5f1e6'; ctx.fillRect(x,y,w,h); ctx.shadowBlur=0; ctx.shadowOffsetY=0;
  noiseFill(ctx,x,y,w,h,2600,'rgba(120,100,60,.06)','rgba(255,255,255,.5)',2);
  // fold crease
  const cr = ctx.createLinearGradient(x+w*0.5-10,0,x+w*0.5+10,0); cr.addColorStop(0,'rgba(0,0,0,0)'); cr.addColorStop(0.5,'rgba(0,0,0,.09)'); cr.addColorStop(1,'rgba(255,255,255,.0)');
  ctx.fillStyle=cr; ctx.fillRect(x+w*0.5-10,y,20,h);
  // header
  ctx.fillStyle=c.col[0]; ctx.fillRect(x,y,w,78);
  emblem(ctx,c.em,x+44,y+39,0.48,c.col[1],c.col[0]);
  ctx.fillStyle=c.col[1]; ctx.textAlign='left'; fitFont(ctx,c.short,F_ENGRAVE,700,28,370,2); ctx.fillText(c.short,x+82,y+40);
  ctx.font=`500 13px ${F_BODY}`; ctx.fillText(c.place.toUpperCase(),x+82,y+62);
  // table
  const cols=[['HOLE',String(c.hole)],['YARDS',String(c.yds)],['PAR',String(c.par)],['SCORE','']];
  const tx=x+22, ty=y+100, cw=(w-44)/4;
  ctx.strokeStyle=shade(c.col[0],0.1); ctx.lineWidth=1.2;
  for(let i=0;i<=4;i++){ ctx.beginPath(); ctx.moveTo(tx+i*cw,ty); ctx.lineTo(tx+i*cw,ty+108); ctx.stroke(); }
  for (const yy of [ty,ty+34,ty+108]){ ctx.beginPath(); ctx.moveTo(tx,yy); ctx.lineTo(tx+w-44,yy); ctx.stroke(); }
  ctx.fillStyle=shade(c.col[0],0.88); ctx.fillRect(tx+0.6,ty+0.6,w-45.2,33);
  ctx.textAlign='center';
  cols.forEach((col,i)=>{ ctx.fillStyle=c.col[0]; ctx.font=`700 13px ${F_BODY}`; ctx.fillText(col[0],tx+cw*i+cw/2,ty+22);
    ctx.font=`600 30px ${F_DISPLAY}`; ctx.fillText(col[1],tx+cw*i+cw/2,ty+82); });
  if (c.hn){ ctx.font=`italic 12px ${F_BODY}`; ctx.fillStyle=shade(c.col[0],0.25); ctx.fillText(c.hn,tx+cw/2,ty+100); }
  if (strokes!=null){
    const sx=tx+cw*3.5, sy=ty+72; ctx.fillStyle='#2f3033'; ctx.font=`700 46px ${F_HAND}`; ctx.fillText(String(strokes),sx,sy+14);
    scoreGlyph(ctx,sx,sy,strokes,c.par,'#2f3033');
  }
  // signatures
  ctx.textAlign='left'; ctx.fillStyle=shade(c.col[0],0.2); ctx.font=`600 11px ${F_BODY}`;
  ctx.fillText("PLAYER'S SIGNATURE",tx,y+h-26); ctx.fillText('ATTESTED',tx+w/2,y+h-26);
  ctx.strokeStyle=shade(c.col[0],0.45); ctx.beginPath(); ctx.moveTo(tx,y+h-40); ctx.lineTo(tx+180,y+h-40); ctx.moveTo(tx+w/2,y+h-40); ctx.lineTo(tx+w/2+180,y+h-40); ctx.stroke();
  ctx.fillStyle='#2f3033'; ctx.font=`600 30px ${F_HAND}`; ctx.fillText('The Tour Player',tx+6,y+h-46);
  ctx.font=`600 26px ${F_HAND}`; ctx.fillText(`Caddie · ${date}`,tx+w/2+6,y+h-46);
  if (strokes!=null){ ctx.font=`600 22px ${F_HAND}`; ctx.fillText(sname,tx+8,ty+150); }
  // tier stamp
  ctx.save(); ctx.translate(x+w-86,y+h-110); ctx.rotate(0.22); ctx.globalAlpha=0.82;
  ctx.strokeStyle=T.m[3]; ctx.fillStyle=T.m[3]; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,48,0,Math.PI*2); ctx.stroke(); ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(0,0,41,0,Math.PI*2); ctx.stroke();
  ctx.font=`700 12px ${F_ENGRAVE}`; arcText(ctx,'THE GRAND TOUR',0,0,32,true,1);
  ctx.textAlign='center'; ctx.font=`800 18px ${F_DISPLAY}`; ctx.fillText(T.name.toUpperCase(),0,8); ctx.restore();
  ctx.restore();
}

function kTag(ctx,c,tier,T,strokes,sname){
  ctx.save(); ctx.translate(300,318); ctx.rotate(0.06);
  // strap
  ctx.strokeStyle=shade(c.col[0],-0.25); ctx.lineWidth=16; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(0,-188); ctx.bezierCurveTo(-60,-300,70,-310,10,-196); ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.12)'; ctx.lineWidth=2; ctx.stroke();
  const w=300, h=380, x=-w/2, y=-h/2+10;
  const shape = new Path2D(); shape.roundRect(x,y,w,h,26);
  ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=28; ctx.shadowOffsetY=14;
  const lg = ctx.createLinearGradient(x,y,x+w,y+h); lg.addColorStop(0,shade(c.col[0],0.12)); lg.addColorStop(1,shade(c.col[0],-0.28));
  ctx.fillStyle=lg; ctx.fill(shape); ctx.shadowBlur=0; ctx.shadowOffsetY=0;
  ctx.save(); ctx.clip(shape); noiseFill(ctx,x,y,w,h,5200,'rgba(0,0,0,.16)','rgba(255,255,255,.06)',2.4); ctx.restore();
  // stitching
  ctx.setLineDash([8,6]); ctx.strokeStyle=c.col[1]; ctx.globalAlpha=0.75; ctx.lineWidth=2.2;
  ctx.beginPath(); ctx.roundRect(x+14,y+14,w-28,h-28,16); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
  // grommet
  ctx.fillStyle=metal(ctx,-20,y+20,20,y+60,tier); ctx.beginPath(); ctx.arc(0,y+40,17,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#141414'; ctx.beginPath(); ctx.arc(0,y+40,9,0,Math.PI*2); ctx.fill();
  // metal plate
  const px=x+34, py=y+84, pw=w-68, ph=230;
  ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=6; ctx.shadowOffsetY=3;
  ctx.fillStyle=metal(ctx,px,py,px+pw,py+ph,tier); ctx.beginPath(); ctx.roundRect(px,py,pw,ph,12); ctx.fill(); ctx.shadowBlur=0; ctx.shadowOffsetY=0;
  ctx.strokeStyle='rgba(0,0,0,.22)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.roundRect(px+8,py+8,pw-16,ph-16,8); ctx.stroke();
  for (const [sx,sy] of [[px+16,py+16],[px+pw-16,py+16],[px+16,py+ph-16],[px+pw-16,py+ph-16]]){ ctx.fillStyle='rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(sx,sy,3.5,0,Math.PI*2); ctx.fill(); }
  // engraving (dark with light offset)
  const engrave = (fn)=>{ ctx.save(); ctx.translate(0,1.2); fn('rgba(255,255,255,.55)'); ctx.restore(); fn(T.ink); };
  engrave(col=>emblem(ctx,c.em,0,py+66,0.78,col,null));
  engrave(col=>{ ctx.fillStyle=col; ctx.textAlign='center'; fitFont(ctx,c.short,F_ENGRAVE,700,22,pw-30,1); spaced(ctx,c.short,0,py+140,1); });
  engrave(col=>{ ctx.fillStyle=col; ctx.font=`600 15px ${F_ENGRAVE}`; spaced(ctx,`HOLE No. ${c.hole} · PAR ${c.par}`,0,py+166,1.5); });
  if (strokes!=null) engrave(col=>{ ctx.fillStyle=col; ctx.font=`700 16px ${F_ENGRAVE}`; spaced(ctx,`${sname.toUpperCase()} · ${T.name.toUpperCase()}`,0,py+198,1.2); });
  // embossed footer
  ctx.fillStyle='rgba(0,0,0,.28)'; ctx.font=`700 15px ${F_DISPLAY}`; ctx.textAlign='center'; spaced(ctx,'MEMBER · THE GRAND TOUR',0,y+h-34,3);
  ctx.fillStyle='rgba(255,255,255,.12)'; spaced(ctx,'MEMBER · THE GRAND TOUR',0,y+h-35.5,3);
  ctx.restore();
}

function kBall(ctx,c,tier,T,strokes,sname){
  // stand
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=24; ctx.shadowOffsetY=12;
  const wood = ctx.createLinearGradient(0,440,0,540); wood.addColorStop(0,'#5a3a22'); wood.addColorStop(1,'#2e1c10');
  ctx.fillStyle=wood; ctx.beginPath(); ctx.moveTo(120,450); ctx.lineTo(480,450); ctx.lineTo(510,540); ctx.lineTo(90,540); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle='#6d4a2d'; ctx.fillRect(120,446,360,8);
  for(let i=0;i<30;i++){ ctx.strokeStyle=`rgba(0,0,0,${0.05+Math.random()*0.08})`; ctx.beginPath(); const yy=458+Math.random()*78; ctx.moveTo(100,yy); ctx.bezierCurveTo(220,yy+6,380,yy-6,500,yy+2); ctx.stroke(); }
  // plaque
  ctx.fillStyle=metal(ctx,170,470,430,520,tier); ctx.beginPath(); ctx.roundRect(170,468,260,56,6); ctx.fill();
  ctx.fillStyle=T.ink; ctx.textAlign='center'; fitFont(ctx,c.short,F_ENGRAVE,700,16,240,1); spaced(ctx,c.short,300,490,1);
  ctx.font=`600 13px ${F_ENGRAVE}`; spaced(ctx, strokes!=null?`No. ${c.hole} · ${sname.toUpperCase()} · ${T.name.toUpperCase()}`:`No. ${c.hole} · PAR ${c.par}`,300,512,1);
  // cup
  ctx.fillStyle=metal(ctx,240,400,360,450,tier); ctx.beginPath(); ctx.moveTo(240,412); ctx.lineTo(360,412); ctx.lineTo(344,450); ctx.lineTo(256,450); ctx.closePath(); ctx.fill();
  // ball
  const cx=300, cy=268, R=152;
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.35)'; ctx.shadowBlur=18; ctx.shadowOffsetY=10;
  const bg = ctx.createRadialGradient(cx-55,cy-60,10,cx,cy,R); bg.addColorStop(0,'#ffffff'); bg.addColorStop(0.6,'#eceeee'); bg.addColorStop(1,'#a9adb0');
  ctx.fillStyle=bg; ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.clip();
  const step=0.13;
  for(let j=-8;j<=8;j++) for(let i=-9;i<=9;i++){
    const u=(i+(j%2?0.5:0))*step, v=j*step*0.87; const r2=u*u+v*v; if(r2>0.98) continue;
    const z=Math.sqrt(1-r2), px=cx+u*R, py=cy+v*R, ang=Math.atan2(v,u), rr=R*0.052;
    ctx.beginPath(); ctx.ellipse(px,py,rr*Math.max(z,0.2),rr,ang,0,Math.PI*2);
    ctx.fillStyle=`rgba(80,90,95,${0.07+0.1*(1-z)})`; ctx.fill();
    ctx.beginPath(); ctx.ellipse(px+rr*0.25,py+rr*0.25,rr*0.6*Math.max(z,0.2),rr*0.6,ang,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.35)'; ctx.fill();
  }
  ctx.restore();
  // print
  emblem(ctx,c.em,cx,cy-30,0.82,c.col[0],'#f2f3f3');
  ctx.fillStyle=c.col[0]; ctx.textAlign='center'; fitFont(ctx,c.short,F_DISPLAY,800,30,220,2); spaced(ctx,c.short,cx,cy+48,2);
  ctx.font=`600 15px ${F_DISPLAY}`; spaced(ctx,`No. ${c.hole}${c.hn?' · '+c.hn.toUpperCase():''}`,cx,cy+70,2);
  const hl = ctx.createRadialGradient(cx-60,cy-70,4,cx-60,cy-70,70); hl.addColorStop(0,'rgba(255,255,255,.85)'); hl.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=hl; ctx.beginPath(); ctx.arc(cx-60,cy-70,70,0,Math.PI*2); ctx.fill();
}

export function drawCertificate(canvas, results){
  const ctx = canvas.getContext('2d'); const W=1200, H=860; const S=canvas.width/W; ctx.setTransform(S,0,0,S,0,0);
  const bg = ctx.createRadialGradient(W/2,H/2,100,W/2,H/2,800); bg.addColorStop(0,'#1d4a30'); bg.addColorStop(1,'#0f2a1b');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H); noiseFill(ctx,0,0,W,H,9000,'rgba(0,0,0,.12)','rgba(255,255,255,.03)',2);
  const gold = metal(ctx,0,0,W,H,1);
  ctx.strokeStyle=gold; ctx.lineWidth=6; ctx.strokeRect(28,28,W-56,H-56); ctx.lineWidth=1.5; ctx.strokeRect(44,44,W-88,H-88);
  ctx.fillStyle=gold; ctx.textAlign='center'; ctx.font=`700 20px ${F_ENGRAVE}`; spaced(ctx,'CERTIFICATE OF COMPLETION',W/2,108,6);
  ctx.font=`800 96px ${F_DISPLAY}`; spaced(ctx,'THE GRAND TOUR',W/2,196,8);
  ctx.fillStyle='#dfe6dc'; ctx.font=`500 19px ${F_BODY}`; ctx.fillText('Twenty signature holes at twenty of the world’s great courses, played in order and finished.',W/2,236);
  const total = results.reduce((a,r)=>a+(r.strokes-r.c.par),0), strokes = results.reduce((a,r)=>a+r.strokes,0);
  results.forEach((r,i)=>{
    const col=i<10?0:1, row=i%10, x=110+col*520, y=292+row*40;
    ctx.textAlign='left'; ctx.fillStyle='#dfe6dc'; ctx.font=`600 19px ${F_BODY}`; ctx.fillText(`${i+1}. ${r.c.name}`,x,y);
    ctx.fillStyle='rgba(223,230,220,.6)'; ctx.font=`500 15px ${F_BODY}`; ctx.fillText(`No. ${r.c.hole} · Par ${r.c.par}`,x+300,y);
    const d=r.strokes-r.c.par; ctx.textAlign='right'; ctx.fillStyle = d<0?'#ff6b6b':'#f4f1e8'; ctx.font=`800 24px ${F_DISPLAY}`; ctx.fillText(fmtToPar(d),x+450,y);
    ctx.fillStyle=metal(ctx,x+462,y-14,x+478,y+2,tierOf(d)); ctx.beginPath(); ctx.arc(x+470,y-7,8,0,Math.PI*2); ctx.fill();
  });
  ctx.strokeStyle='rgba(223,230,220,.25)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(110,712); ctx.lineTo(W-110,712); ctx.stroke();
  ctx.textAlign='left'; ctx.fillStyle='#dfe6dc'; ctx.font=`600 18px ${F_BODY}`; ctx.fillText(`${strokes} strokes`,110,760);
  ctx.font=`600 34px ${F_HAND}`; ctx.fillText(new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),110,800);
  ctx.textAlign='right'; ctx.fillStyle=total<0?'#ff6b6b':'#f4f1e8'; ctx.font=`800 84px ${F_DISPLAY}`; ctx.fillText(fmtToPar(total),W-230,800);
  ctx.fillStyle='rgba(223,230,220,.7)'; ctx.font=`600 15px ${F_BODY}`; ctx.fillText('TOUR TOTAL TO PAR',W-230,740);
  // seal
  const sx=W-140, sy=770; ctx.fillStyle=gold; ctx.beginPath(); for(let i=0;i<36;i++){ const a=i/36*Math.PI*2, r=i%2?54:62; ctx.lineTo(sx+Math.cos(a)*r, sy+Math.sin(a)*r);} ctx.closePath(); ctx.fill();
  ctx.fillStyle='#0f2a1b'; ctx.beginPath(); ctx.arc(sx,sy,44,0,Math.PI*2); ctx.fill();
  emblem(ctx,'flagpin',sx,sy,0.6,gold,null);
}

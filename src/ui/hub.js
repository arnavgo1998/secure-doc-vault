// The clubhouse noticeboard: leaderboard, trophy cabinet, keepsake awards and the Grand Tour certificate.
import { COURSES } from '../data/courses.js';
import { TIERS, tierOf, scoreName, fmtToPar } from '../data/tiers.js';
import { drawKeepsake, drawCertificate, KS_LABEL } from './keepsakes.js';
import { startHole, endHole, setQuality, currentQuality } from '../game/game.js';
import { toast } from '../game/hud.js';
import { SND } from '../audio/audio.js';
import { savedQuality, saveQuality, resolveQuality } from '../render/quality.js';
const $ = (s) => document.querySelector(s);
const STORE='grand-tour-v2';
let save={best:{}};
try { const s=JSON.parse(localStorage.getItem(STORE)); if(s && s.best) save=s; } catch(e){}
const persist=()=>{ try{ localStorage.setItem(STORE, JSON.stringify(save)); }catch(e){} };
const isOpen=i=> i===0 || !!save.best[COURSES[i-1].id];
const done=()=>COURSES.filter(c=>save.best[c.id]);

function renderBoard(){
  const list=$('#rows'); list.innerHTML='';
  COURSES.forEach((c,i)=>{
    const b=save.best[c.id], open=isOpen(i), next=open && !b;
    const li=document.createElement('li'); li.className='row'+(b?' done':'')+(next?' next':'')+(!open?' locked':'');
    const d=b?b.strokes-c.par:null;
    li.innerHTML=`<span class="pos">${i+1}</span>
      <span class="nm"><b>${c.name}</b><small>${c.place}</small></span>
      <span class="hl">No. ${c.hole}<small>${c.hn||'&nbsp;'}</small></span>
      <span class="pr">${c.par}</span><span class="yd">${c.yds}</span>
      <span class="sc ${d!==null&&d<0?'under':''}">${d===null?'–':fmtToPar(d)}</span>
      <span class="act"></span>`;
    const act=li.querySelector('.act');
    if (b){ const t=document.createElement('span'); t.className='tierdot t-'+TIERS[tierOf(d)].k; t.title=TIERS[tierOf(d)].name; act.appendChild(t); }
    const btn=document.createElement('button'); btn.type='button'; btn.className='play';
    btn.textContent= !open ? 'Locked' : b ? 'Replay' : 'Tee off'; btn.disabled=!open;
    btn.setAttribute('aria-label', `${btn.textContent}: ${c.name}`);
    btn.addEventListener('click',()=>play(i)); act.appendChild(btn);
    list.appendChild(li);
  });
  const ds=done(); const tot=ds.reduce((a,c)=>a+save.best[c.id].strokes-c.par,0);
  $('#mTotal').textContent= ds.length?fmtToPar(tot):'–'; $('#mTotal').classList.toggle('under', tot<0 && ds.length>0);
  $('#mThru').textContent= `${ds.length}`; $('#mKeep').textContent= `${ds.length}/20`;
  $('#certBtn').hidden = ds.length<20;
  const ni=COURSES.findIndex((c,i)=>isOpen(i)&&!save.best[c.id]);
  $('#nextBtn').hidden = ni<0; if(ni>=0){ $('#nextBtn').textContent=`Tee off at ${COURSES[ni].name}`; $('#nextBtn').onclick=()=>play(ni); }
}
function renderCabinet(){
  const g=$('#shelf'); g.innerHTML='';
  COURSES.forEach((c,i)=>{
    const b=save.best[c.id]; const slot=document.createElement('button'); slot.type='button'; slot.className='slot'+(b?' won':''); slot.dataset.i=i;
    const cv=document.createElement('canvas'); cv.width=cv.height=280; slot.appendChild(cv);
    const d=b?b.strokes-c.par:0, t=b?tierOf(d):2;
    drawKeepsake(cv,c,t,b?b.strokes:null,b?{date:b.date}:{silhouette:'rgba(8,22,14,.55)'});
    const pl=document.createElement('span'); pl.className='plaque'+(b?' t-'+TIERS[t].k:'');
    pl.innerHTML=`<b>${c.short}</b><small>${b?`${TIERS[t].name} · ${KS_LABEL[c.ks]}`:KS_LABEL[c.ks]}</small>`; slot.appendChild(pl);
    slot.setAttribute('aria-label', b?`${c.name} ${KS_LABEL[c.ks]}, ${TIERS[t].name}`:`${c.name}: not yet won`);
    slot.addEventListener('click',()=>viewItem(i)); g.appendChild(slot);
  });
}
function refresh(){ renderBoard(); renderCabinet(); }

function openModal(id){ const m=$(id); m.hidden=false; document.body.classList.add('modal-open'); const f=m.querySelector('button'); f&&f.focus(); }
function closeModal(id){ $(id).hidden=true; document.body.classList.remove('modal-open'); }
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal('#'+b.closest('.modal').id)));
window.addEventListener('keydown',e=>{ if(e.key==='Escape') document.querySelectorAll('.modal:not([hidden])').forEach(m=>closeModal('#'+m.id)); });

function viewItem(i){
  const c=COURSES[i], b=save.best[c.id];
  const d=b?b.strokes-c.par:0, t=tierOf(d), cv=$('#viewCanvas');
  drawKeepsake(cv,c,b?t:2,b?b.strokes:null,b?{date:b.date}:{silhouette:'rgba(8,22,14,.6)'});
  $('#viewTitle').textContent = c.name; $('#viewSub').textContent = `${KS_LABEL[c.ks]} · No. ${c.hole}${c.hn?' · '+c.hn:''} · Par ${c.par} · ${c.yds} yds`;
  $('#viewTier').className='tier '+(b?'t-'+TIERS[t].k:'t-none'); $('#viewTier').textContent = b?`${TIERS[t].name} · ${scoreName(b.strokes,c.par)} (${b.strokes})`:'Not yet won';
  $('#viewFact').textContent = c.fact; $('#viewLore').innerHTML=''; c.cu.lore.forEach(l=>{ const li=document.createElement('li'); li.textContent=l; $('#viewLore').appendChild(li); }); $('#viewDate').textContent = b?`Won ${b.date}`:(isOpen(i)?'Play this hole to win it.':'Finish the previous course to unlock it.');
  const pb=$('#viewPlay'); pb.hidden=!isOpen(i); pb.textContent = b?'Replay this hole':'Tee off'; pb.onclick=()=>{ closeModal('#view'); play(i); };
  openModal('#view');
}

let current=-1;
function play(i){
  current=i; SND.init(); closeModal('#award'); closeModal('#view');
  $('#loading').hidden=false; $('#loadName').textContent=COURSES[i].name;
  startHole(COURSES[i], s=>onHoleDone(i,s), step=>{ $('#loadStep').textContent=step+'…'; })
    .catch(err=>{ console.error(err); endHole(); toast('This course could not load on this device. Try a lower graphics setting.', true); })
    .finally(()=>{ $('#loading').hidden=true; });
}
function backToHub(){ endHole(); refresh(); }
$('#backBtn').addEventListener('click', backToHub);
$('#musicBtn').addEventListener('click', ()=>{ const on=SND.toggleMusic(); $('#musicBtn').textContent=on?'Music on':'Music off'; $('#musicBtn').setAttribute('aria-pressed',on?'false':'true'); });
$('#musicBtn').textContent=SND.musicOn?'Music on':'Music off';
const qs=$('#qualitySel'); qs.value=savedQuality(); const showQ=()=>{ const q=resolveQuality(qs.value); $('#qualityNow').textContent = qs.value==='auto' ? `(${q.label} on this device)` : ''; }; showQ();
qs.addEventListener('change',()=>{ saveQuality(qs.value); setQuality(qs.value); showQ(); });
$('#muteBtn').addEventListener('click', ()=>{ const m=SND.toggle(); $('#muteBtn').setAttribute('aria-pressed', m?'true':'false'); $('#muteBtn').textContent = m?'Sound off':'Sound on'; });
$('#muteBtn').textContent = SND.muted?'Sound off':'Sound on';

function onHoleDone(i, strokes){
  const c=COURSES[i], prior=save.best[c.id], d=strokes-c.par, t=tierOf(d);
  const date=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  let shown;
  if (!prior){ save.best[c.id]={strokes,date}; persist(); shown={strokes,t,date,fresh:true}; }
  else shown={strokes:prior.strokes, t:tierOf(prior.strokes-c.par), date:prior.date, fresh:false};
  const cv=$('#awardCanvas'); drawKeepsake(cv,c,shown.t,shown.strokes,{date:shown.date});
  $('#awardKicker').textContent = shown.fresh ? 'Keepsake earned' : 'Round complete';
  $('#awardTitle').textContent = `${scoreName(strokes,c.par)} at ${c.name}`;
  $('#awardTier').className='tier t-'+TIERS[shown.t].k; $('#awardTier').textContent=`${TIERS[shown.t].name} ${KS_LABEL[c.ks].toLowerCase()}`;
  $('#awardText').textContent = shown.fresh
    ? `You took ${strokes} on No. ${c.hole}${c.hn?', '+c.hn+',':''} a par ${c.par}. Your ${KS_LABEL[c.ks].toLowerCase()} is cast in ${TIERS[shown.t].name.toLowerCase()} and goes into the cabinet for good.`
    : `You took ${strokes} this time. Your ${TIERS[shown.t].name.toLowerCase()} keepsake from ${shown.date} stays as it is: the first round counts.`;
  const ni=i+1<COURSES.length?i+1:-1;
  const nb=$('#awardNext'); nb.hidden = ni<0 || !isOpen(ni); if(ni>=0) { nb.textContent=`Next: ${COURSES[ni].name}`; nb.onclick=()=>{ closeModal('#award'); endHole(); refresh(); play(ni); }; }
  $('#awardCabinet').onclick=()=>{ closeModal('#award'); backToHub(); const s=document.querySelector(`.slot[data-i="${i}"]`); if(s){ s.scrollIntoView({block:'center',behavior:'smooth'}); s.classList.add('flash'); setTimeout(()=>s.classList.remove('flash'),2400); }
    if (done().length===20 && shown.fresh) setTimeout(showCert, 900); };
  SND.chime(); openModal('#award');
}
function showCert(){
  const res=COURSES.map(c=>({c,strokes:save.best[c.id].strokes})); drawCertificate($('#certCanvas'),res); openModal('#cert');
}
$('#certBtn').addEventListener('click', showCert);

export const fontsReady = Promise.all(['800 40px "Big Shoulders Display"','600 20px "Big Shoulders Display"','700 20px "Cinzel"','600 20px "Caveat"','500 16px "Instrument Sans"'].map(f=>document.fonts.load(f).catch(()=>{})));
refresh(); fontsReady.then(refresh);

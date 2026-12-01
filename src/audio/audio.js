// Sound, all synthesised in the browser: club strikes, the cup, water, wind, birdsong and a small regional score.
export const SND = (() => {
  let ac=null, master=null, amb=null, muted=false, noiseBuf=null, birdTimer=null, musicBus=null, verb=null, musicTimer=null, musicOn=true, musicGen=0;
  try { musicOn = localStorage.getItem('grand-tour-music')!=='0'; } catch(e){}
  try { muted = localStorage.getItem('grand-tour-muted')==='1'; } catch(e){}
  function init(){
    if (ac) { if (ac.state==='suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){ return; }
    master = ac.createGain(); master.gain.value = muted?0:0.9; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate*2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    // soft hall reverb for the music
    const len=ac.sampleRate*3.2, ir=ac.createBuffer(2,len,ac.sampleRate);
    for(let ch=0;ch<2;ch++){ const b=ir.getChannelData(ch); for(let i=0;i<len;i++) b[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6); }
    verb=ac.createConvolver(); verb.buffer=ir; musicBus=ac.createGain(); musicBus.gain.value=musicOn?1:0;
    const wet=ac.createGain(); wet.gain.value=0.55; const dry=ac.createGain(); dry.gain.value=0.6;
    musicBus.connect(dry); dry.connect(master); musicBus.connect(verb); verb.connect(wet); wet.connect(master);
  }
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  function pluck(midi, t0, vel, len=4.5){
    if(!ac) return; const t=ac.currentTime+t0, f=mtof(midi);
    const o1=ac.createOscillator(), o2=ac.createOscillator(); o1.type='triangle'; o2.type='sine'; o1.frequency.value=f; o2.frequency.value=f*2.001;
    const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(2600,t); lp.frequency.exponentialRampToValueAtTime(700,t+len);
    const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vel,t+0.012); g.gain.exponentialRampToValueAtTime(vel*0.35,t+0.5); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    const g2=ac.createGain(); g2.gain.value=0.25; o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(musicBus); o1.start(t); o2.start(t); o1.stop(t+len+0.1); o2.stop(t+len+0.1);
  }
  const SONGS = {
    us:  { chords:[[48,60,64,67,71],[45,57,60,64,67],[41,53,57,60,64],[43,55,59,62,67]], mel:[72,74,76,79,81,84], beat:2.6 },
    scot:{ chords:[[38,50,57,62,65],[36,48,55,60,64],[38,50,57,62,65],[33,45,52,57,60]], mel:[62,64,65,67,69,72,74], beat:2.9, drone:[38,45] },
    ie:  { chords:[[43,55,62,67,71],[40,52,59,64,67],[36,48,55,60,64],[38,50,57,62,66]], mel:[67,69,71,74,76,79], beat:2.8, drone:[43,50] },
    aus: { chords:[[41,53,57,60,64],[43,55,59,62,66],[40,52,55,59,62],[45,57,60,64,67]], mel:[65,67,69,71,72,76,77], beat:2.7 },
  };
  function noise(dur, type, f, q, gain, t0=0, attack=0.002){
    if(!ac) return; const t=ac.currentTime+t0;
    const s=ac.createBufferSource(); s.buffer=noiseBuf; const fl=ac.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q;
    const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(gain,t+attack); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t+dur+0.05); return fl;
  }
  function tone(freq, dur, type='sine', gain=0.2, t0=0, slideTo){
    if(!ac) return; const t=ac.currentTime+t0; const o=ac.createOscillator(); o.type=type; o.frequency.setValueAtTime(freq,t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
    const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(gain,t+0.005); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05);
  }
  return {
    init,
    get muted(){ return muted; },
    toggle(){ muted=!muted; try{localStorage.setItem('grand-tour-muted',muted?'1':'0');}catch(e){} if(master) master.gain.value=muted?0:0.9; return muted; },
    strike(p){ init(); const w=noise(0.35,'bandpass',600+900*p,0.7,0.12*p,0,0.12); noise(0.09,'highpass',2500,0.6,0.55); tone(1900,0.05,'triangle',0.25); tone(260,0.08,'sine',0.25,0,120); },
    putt(p){ init(); tone(1200,0.06,'triangle',0.12+0.12*p); tone(520,0.07,'sine',0.12); noise(0.03,'highpass',3000,0.5,0.15); },
    land(firm){ init(); noise(0.12,'lowpass',firm?700:350,0.7,firm?0.22:0.12); },
    sand(){ init(); noise(0.35,'bandpass',1800,0.4,0.25); },
    splash(){ init(); noise(0.9,'lowpass',900,0.5,0.5,0,0.01); noise(0.5,'bandpass',2600,1,0.12,0.05); },
    tree(){ init(); noise(0.4,'bandpass',3500,0.8,0.25); tone(320,0.05,'square',0.06,0.02); },
    cup(){ init(); tone(880,0.06,'triangle',0.2); tone(640,0.08,'triangle',0.18,0.07); tone(420,0.12,'triangle',0.2,0.15); noise(0.15,'lowpass',500,0.5,0.25,0.15); },
    cheer(){ init(); for(let i=0;i<4;i++) noise(1.6,'bandpass',900+i*500,0.4,0.12,i*0.08,0.25); },
    chime(){ init(); [523,659,784,1046].forEach((f,i)=>tone(f,0.9,'sine',0.12,i*0.12)); },
    get musicOn(){ return musicOn; },
    toggleMusic(){ musicOn=!musicOn; try{localStorage.setItem('grand-tour-music',musicOn?'1':'0');}catch(e){} if(musicBus) musicBus.gain.setTargetAtTime(musicOn?1:0, ac.currentTime, 0.4); return musicOn; },
    music(region){
      init(); this.stopMusic(); if(!ac) return; const song=SONGS[region]||SONGS.us; const gen=++musicGen; let bar=0;
      let droneNodes=[];
      if (song.drone){ song.drone.forEach(m=>{ const o=ac.createOscillator(); o.type='sine'; o.frequency.value=mtof(m); const g=ac.createGain(); g.gain.setValueAtTime(0.0001,ac.currentTime); g.gain.exponentialRampToValueAtTime(0.018,ac.currentTime+4); o.connect(g); g.connect(musicBus); o.start(); droneNodes.push(o); }); }
      this._drone=droneNodes;
      const play=()=>{ if(gen!==musicGen) return; const ch=song.chords[bar%song.chords.length], B=song.beat;
        ch.forEach((m,i)=>pluck(m, i*0.09+Math.random()*0.03, i===0?0.05:0.032, B*2.2));
        let t=B*0.5; const nMel = Math.random()<0.35?0:1+Math.floor(Math.random()*3);
        for(let k=0;k<nMel;k++){ pluck(song.mel[Math.floor(Math.random()*song.mel.length)], t, 0.03+Math.random()*0.015, 3.5); t+=B*(0.5+Math.random()*0.6); }
        bar++; musicTimer=setTimeout(play, B*2*1000); };
      musicTimer=setTimeout(play, 600);
    },
    stopMusic(){ musicGen++; clearTimeout(musicTimer); if(this._drone){ this._drone.forEach(o=>{ try{o.stop(ac.currentTime+0.5);}catch(e){} }); this._drone=null; } },
    ambience(biome, mph=8){
      init(); this.stopAmbience(); if(!ac) return;
      const s=ac.createBufferSource(); s.buffer=noiseBuf; s.loop=true;
      const fl=ac.createBiquadFilter(); const g=ac.createGain();
      const coastal = biome==='coast' || biome==='links';
      fl.type='lowpass'; fl.frequency.value = coastal?500:260; g.gain.value = (coastal?0.04:0.02) + mph*0.0012;
      const lfo=ac.createOscillator(); lfo.frequency.value = coastal?0.11:0.07; const lg=ac.createGain(); lg.gain.value = (coastal?0.03:0.01) + mph*0.001;
      lfo.connect(lg); lg.connect(g.gain); s.connect(fl); fl.connect(g); g.connect(master); s.start(); lfo.start();
      amb={s,lfo};
      const bird = ()=>{ if(!amb) return; const base=2200+Math.random()*2200; const n=2+Math.floor(Math.random()*4);
        for(let i=0;i<n;i++) tone(base*(0.9+Math.random()*0.2),0.08,'sine',coastal?0.018:0.03,i*0.11,base*(1.1+Math.random()*0.3));
        birdTimer=setTimeout(bird, 1800+Math.random()*(coastal?7000:3500)); };
      birdTimer=setTimeout(bird,1200);
    },
    stopAmbience(){ if(amb){ try{amb.s.stop(); amb.lfo.stop();}catch(e){} amb=null; } clearTimeout(birdTimer); }
  };
})();

// Keepsake metals and golf scoring names.
export const TIERS = [
  { k:'platinum', name:'Platinum', sub:'Eagle or better', m:['#fbfdfe','#c3ccd2','#eef3f6','#8b979f'], ink:'#3a4650' },
  { k:'gold',     name:'Gold',     sub:'Birdie',          m:['#fff1b8','#d4a437','#f6d77a','#8d6514'], ink:'#5b420c' },
  { k:'silver',   name:'Silver',   sub:'Par',             m:['#f4f6f8','#a9b1b8','#dde2e6','#6e777f'], ink:'#3c4248' },
  { k:'bronze',   name:'Bronze',   sub:'Bogey',           m:['#f3c896','#b0703a','#d99a5f','#6c3d18'], ink:'#4a2a10' },
  { k:'pewter',   name:'Pewter',   sub:'Double bogey or worse', m:['#c9ccce','#7d8186','#a6aaae','#4d5155'], ink:'#2c2f32' },
];
export function tierOf(diff){ return diff<=-2?0: diff===-1?1: diff===0?2: diff===1?3: 4; }
export function scoreName(strokes, par){
  if (strokes===1) return 'Hole in one';
  const d = strokes-par;
  return ({'-3':'Albatross','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Double bogey','3':'Triple bogey'})[d] || ('+'+d);
}
export function fmtToPar(d){ return d===0?'E': d>0?('+'+d):String(d); }


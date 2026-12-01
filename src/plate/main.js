// The Road Hole: sign the book, play the plate, see your name gilded, take the print home.
import './plate.css';
import { loadFonts, makeCanvas, paperSheet, PALETTE as C } from './ink.js';
import { buildRoadHole, renderPlate, VIEWS, PW, PH, MAP } from './roadhole.js';
import { createGame } from './game.js';
import { drawStamp } from './stamp.js';
import { SOUND } from './sound.js';
import { mulberry, TAU } from '../lib/math.js';

const $ = (s) => document.querySelector(s);
const OPENS = [[1873, 'Tom Kidd'], [1876, 'Bob Martin'], [1879, 'Jamie Anderson'], [1882, 'Bob Ferguson'], [1885, 'Bob Martin'], [1888, 'Jack Burns'], [1891, 'Hugh Kirkaldy'], [1895, 'J. H. Taylor'], [1900, 'J. H. Taylor'], [1905, 'James Braid'],
  [1910, 'James Braid'], [1921, 'Jock Hutchison'], [1927, 'Bobby Jones'], [1933, 'Denny Shute'], [1939, 'Dick Burton'], [1946, 'Sam Snead'], [1955, 'Peter Thomson'], [1957, 'Bobby Locke'], [1960, 'Kel Nagle'], [1964, 'Tony Lema'],
  [1970, 'Jack Nicklaus'], [1978, 'Jack Nicklaus'], [1984, 'Seve Ballesteros'], [1990, 'Nick Faldo'], [1995, 'John Daly'], [2000, 'Tiger Woods'], [2005, 'Tiger Woods'], [2010, 'Louis Oosthuizen'], [2015, 'Zach Johnson'], [2022, 'Cameron Smith']];
const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const today = new Date(), dateLong = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), dateShort = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

// ----- materials: baize, paper and oak, made once -----
function baize() { const cv = makeCanvas(420, 420), x = cv.getContext('2d'), r = mulberry(8); x.fillStyle = '#1f3d2c'; x.fillRect(0, 0, 420, 420); const img = x.getImageData(0, 0, 420, 420), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 22; d[i] += n * 0.6; d[i + 1] += n; d[i + 2] += n * 0.6; } x.putImageData(img, 0, 0);
  for (let i = 0; i < 2600; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; x.lineWidth = 0.6; const px = r() * 420, py = r() * 420, a = r() * TAU; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 5, py + Math.sin(a) * 5); x.stroke(); } return cv; }
function oak() { const W = 1400, H = 900, cv = makeCanvas(W, H), x = cv.getContext('2d'), r = mulberry(31); const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#4a2f1b'); g.addColorStop(0.5, '#38230f'); g.addColorStop(1, '#2a180b'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) { const y = r() * H, amp = 2 + r() * 7, ph = r() * TAU, f = 0.002 + r() * 0.004; x.strokeStyle = r() < 0.55 ? `rgba(20,10,4,${0.08 + r() * 0.2})` : `rgba(160,110,60,${0.03 + r() * 0.07})`; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); for (let px = 0; px <= W; px += 20) { const yy = y + Math.sin(px * f + ph) * amp; px ? x.lineTo(px, yy) : x.moveTo(px, yy); } x.stroke(); }
  const v = x.createRadialGradient(W * 0.4, H * 0.3, 100, W / 2, H / 2, W * 0.75); v.addColorStop(0, 'rgba(255,220,160,.08)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = v; x.fillRect(0, 0, W, H); return cv; }
function scrawl(seed, len = 1) { const r = mulberry(seed); let d = `M4 ${12 + r() * 6}`, x = 4; const n = Math.round((7 + r() * 6) * len); for (let i = 0; i < n; i++) { const w = 6 + r() * 12; d += ` q${w * 0.3} ${-10 - r() * 8} ${w * 0.55} ${-1 + r() * 4} t${w * 0.45} ${r() * 4 - 2}`; x += w; if (r() < 0.22) d += ` m6 0`; }
  return `<svg viewBox="0 0 ${Math.max(60, x + 20)} 24" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><path d="${d}" fill="none" stroke="#27251f" stroke-width="1" stroke-linecap="round"/></svg>`; }

const ledgerRows = [[1867, 3], [1921, 5], [1960, 9], [1984, 12], [2005, 17]].map(([y, s]) => `<tr><td>${y}</td><td>${scrawl(s)}</td><td>${scrawl(s + 40, 0.7)}</td></tr>`).join('');
$('#app').innerHTML = `
<section class="scene" id="book">
  <div class="paper book">
    <canvas id="vignette" width="1520" height="290" aria-hidden="true"></canvas>
    <h1>ST ANDREWS</h1>
    <p class="sub">The Old Course · the Seventeenth</p>
    <p class="lead">Golf has been played on this ground for six hundred years. The links rests on Sundays. Today it is yours for one hole.</p>
    <table class="ledger" aria-label="Visitors' book">
      <thead><tr><th>DATE</th><th>NAME</th><th>FROM</th></tr></thead>
      <tbody>${ledgerRows}<tr class="today"><td>${dateShort}</td><td colspan="2"><input id="signName" maxlength="26" autocomplete="off" spellcheck="false" placeholder="sign the visitors’ book" aria-label="Your name"></td></tr></tbody>
    </table>
    <div class="row"><button class="press" id="walk" type="button">WALK TO THE TEE</button><button class="quiet" id="snd0" type="button"></button></div>
  </div>
</section>
<section class="scene" id="table" hidden>
  <div class="sheet"><canvas id="plate" aria-label="The Road Hole. Pull back on the plate and let go to play a stroke."></canvas></div>
  <aside class="paper notebook" aria-live="polite">
    <h2>No. 17</h2><p class="meta">The Road Hole · par four</p><div class="rule"></div>
    <div class="facts"><div><small>STROKES</small><b id="fStrokes">0</b></div><div><small>TO THE FLAG</small><b id="fDist">495 yds</b></div><div><small>LIE</small><b id="fLie">Tee</b></div><div><small>WIND</small><b id="fWind"></b></div></div>
    <svg id="tally" viewBox="0 0 200 30" aria-hidden="true"></svg>
    <p id="note"></p><div id="live"></div>
    <p id="lore"></p>
    <div class="row"><p class="how">Pull back anywhere on the plate and let go.</p><button class="quiet" id="snd1" type="button"></button></div>
  </aside>
</section>
<section class="scene" id="board" hidden>
  <div class="panel"><h2 class="gilt">THE OPEN CHAMPIONSHIP</h2><p class="cap gilt">WON AT ST ANDREWS</p><ol class="champs gilt">${OPENS.map(([y, n]) => `<li><span>${y}</span><span>${n.toUpperCase()}</span></li>`).join('')}</ol></div>
  <div class="panel yours"><h2 class="gilt">THE ROAD HOLE</h2><p class="line gilt">PLAYED BY</p><div class="big gilt" id="gName"></div><p class="line gilt" id="gDate"></p><div class="score gilt" id="gScore"></div><p class="line gilt" id="gWord"></p></div>
  <div class="after"><button class="press" id="toKeep" type="button" disabled>TAKE YOUR PRINT</button></div>
</section>
<section class="scene" id="keep" hidden>
  <canvas id="stampCanvas" width="1120" height="1520"></canvas><canvas id="printCanvas" width="1320" height="1920"></canvas>
  <div class="words"><h2>YOURS TO KEEP</h2><p id="keepLine"></p><button class="press" id="again" type="button">PLAY THE HOLE AGAIN</button></div>
</section>`;

function show(id) { for (const s of document.querySelectorAll('.scene')) { if (s.id === id) { s.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('on'))); } else if (!s.hidden) { s.classList.remove('on'); setTimeout(() => { if (!s.classList.contains('on')) s.hidden = true; }, 900); } } }
const sndLabel = () => { for (const b of [$('#snd0'), $('#snd1')]) { b.textContent = SOUND.on ? 'Sound is on' : 'Sound is off'; b.setAttribute('aria-pressed', String(!SOUND.on)); } };
for (const b of [$('#snd0'), $('#snd1')]) b.addEventListener('click', () => { SOUND.init(); SOUND.toggle(); sndLabel(); }); sndLabel();

// ----- the caddie's notebook -----
let writeTimer = null;
const ui = {
  note(text) { clearInterval(writeTimer); const el = $('#note'); $('#live').textContent = ''; if (!text) { el.textContent = ''; return; } let i = 0; el.textContent = ''; writeTimer = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) clearInterval(writeTimer); }, 28); },
  live(text) { $('#live').textContent = text.toUpperCase(); },
  status(s) { $('#fStrokes').textContent = s.strokes; $('#fDist').textContent = s.done ? '—' : s.onGreen ? `${Math.max(1, Math.round(s.dist * 3))} ft` : `${Math.round(s.dist)} yds`; $('#fLie').textContent = s.lie; $('#fWind').textContent = `${s.wind.mph} mph`; $('#lore').textContent = s.lore || '';
    let d = ''; for (let i = 0; i < s.strokes; i++) { const g = Math.floor(i / 5), k = i % 5, x0 = 6 + g * 44; d += k < 4 ? `M${x0 + k * 8} 5 l${(i % 2) - 0.5} 20 ` : `M${x0 - 4} 21 L${x0 + 30} 8 `; }
    $('#tally').innerHTML = `<path d="${d}" fill="none" stroke="#3a3d4a" stroke-width="1.5" stroke-linecap="round"/>`; },
};

let Y = null, game = null, player = '';
async function boot() {
  await loadFonts();
  const root = document.documentElement.style;
  root.setProperty('--baize-img', `url(${baize().toDataURL('image/jpeg', 0.8)})`); root.setProperty('--paper-img', `url(${paperSheet(700, 900, 5).toDataURL('image/jpeg', 0.82)})`); root.setProperty('--oak-img', `url(${oak().toDataURL('image/jpeg', 0.8)})`);
  Y = buildRoadHole();
  // the town skyline from the plate heads the visitors' book
  const full = renderPlate(Y, VIEWS.full, 2), tmp = makeCanvas(PW * 2, PH * 2); { const t = tmp.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.drawImage(full.col, 3, -2); t.drawImage(full.ink, 0, 0); }
  const vg = $('#vignette').getContext('2d'); vg.drawImage(tmp, MAP.x0 * 2, 108 * 2, (MAP.x1 - MAP.x0) * 2, 145 * 2, 0, 0, 1520, 290);
  try { const n = localStorage.getItem('road-hole-name'); if (n) $('#signName').value = n; } catch { /* private mode */ }
  show('book'); document.body.dataset.ready = '1';
}
function start() {
  player = ($('#signName').value || '').trim() || 'A Visitor'; try { localStorage.setItem('road-hole-name', player === 'A Visitor' ? '' : player); } catch { /* ignore */ }
  SOUND.init(); show('table');
  setTimeout(() => { if (game) game.stop(); game = createGame(Y, $('#plate'), ui, finished); SOUND.room(10); ui.status({ strokes: 0, dist: 495, lie: 'Tee', wind: { mph: '·' }, lore: '' }); ui.note('Good morning. The seventeenth. Take your time.'); }, 500);
}
function finished({ strokes }) {
  setTimeout(() => {
    show('board'); SOUND.quiet(); $('#gName').textContent = ''; $('#gScore').textContent = ''; $('#gWord').textContent = ''; $('#gDate').textContent = dateLong.toUpperCase(); $('#toKeep').disabled = true;
    const name = player.toUpperCase(); let i = 0;
    setTimeout(function letter() { if (i < name.length) { $('#gName').textContent = name.slice(0, ++i); if (name[i - 1] !== ' ') SOUND.gild(); setTimeout(letter, 170); return; }
      setTimeout(() => { $('#gScore').textContent = String(strokes); const d = strokes - 4; $('#gWord').textContent = strokes === 1 ? 'IN ONE' : d <= -2 ? 'AN EAGLE' : d === -1 ? 'A BIRDIE' : d === 0 ? 'IN PAR' : d === 1 ? 'A BOGEY' : `${NUM[strokes] ? NUM[strokes].toUpperCase() : strokes} STROKES`; $('#toKeep').disabled = false; $('#toKeep').focus(); }, 500); }, 1400);
    $('#toKeep').onclick = () => { drawStamp($('#stampCanvas'), { name: player, strokes: NUM[strokes] || strokes, year: today.getFullYear() }); game.print($('#printCanvas'), player, dateLong);
      $('#keepLine').textContent = `A block print of the hole, and the plate with your ${NUM[strokes] || strokes} strokes drawn on it.`; show('keep'); };
  }, 1200);
}
$('#walk').addEventListener('click', start);
$('#signName').addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
$('#again').addEventListener('click', start);
boot();
void C;
// A hook for the screenshot script: jump straight to the honours board.
if (location.hash === '#proof') window.__proof = (n) => finished({ strokes: n });

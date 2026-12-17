/** Build a single-file, offline review from approved synthetic captures only. */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const scenes = [
  [
    "decision-risk",
    "Executive intelligence",
    "Ten days late.",
    "Birch & Reed Law is £280 under its cost baseline. Why is delivery forecast ten days late?",
    "Birch & Reed Law shows a late release and positive forecast profit.",
  ],
  [
    "specialist-handoffs",
    "Department handoffs",
    "One decision, three handoffs.",
    "The discovery brief is awaiting approval. Scope, positioning and the sitemap all depend on that decision.",
    "The Discovery brief is linked to three dependent stages in Execution.",
  ],
  [
    "shared-capacity",
    "Schedule simulation",
    "What if reviews happened today?",
    "With same-day reviews and three producer hours a day, Birch could finish three days early. The calendar stays unchanged.",
    "The trial calendar shows revised release dates beside the shared bookings.",
  ],
  [
    "shared-commercial",
    "Project economics",
    "Where does £3,020 go?",
    "Production accounts for £1,080 in labour. The £6,400 fee leaves £3,380 in forecast profit. Waiting adds no labour cost.",
    "The cost diagram shows the Production department selected and 18 hours of work.",
  ],
  [
    "brand-comparison",
    "Brand studio",
    "One brief, three identities.",
    "Lead with a question, a clear fee or a personal invitation? Compare Birch & Reed’s voice, type and imagery together.",
    "Three saved Birch & Reed Law moodboards show editorial, modern and organic identities.",
  ],
  [
    "passage-edit",
    "Copy studio · Practice",
    "Would you promise “always”?",
    "Willow’s writer tries an invitation in place of a guarantee. The page shows the revision before the draft changes.",
    "A proposed change to Willow Advisory’s About page replaces a guarantee with an offer to talk.",
  ],
  [
    "saved-website",
    "Website production",
    "Review the actual pages.",
    "In a separate test, approved design and copy become a website proof. Release still requires QA and human approval.",
    "Saved Willow Advisory website proof with the approved headline and colours.",
  ],
  [
    "decision-profit",
    "Scope review",
    "One more revision?",
    "Eastmere forecasts £1,190 in profit. At £60 an hour, how much extra copywriting can the team absorb?",
    "Eastmere Arts shows a forecast margin of 30.9 percent before extra hours.",
  ],
  [
    "decision-loss",
    "Profit simulation",
    "The twentieth hour.",
    "Nineteen extra hours leave £50. Twenty mean a £10 loss. Agree a smaller revision or quote for the additional work.",
    "At twenty additional Content hours Eastmere crosses into a forecast loss.",
  ],
];
const root = new URL("../", import.meta.url);
const asset = async (file, type) =>
  "data:" +
  type +
  ";base64," +
  (await readFile(new URL(file, root))).toString("base64");
const font = await asset(
  "apps/web/public/fonts/instrument-sans-latin.woff2",
  "font/woff2",
);
const license = await readFile(
  new URL("apps/web/public/fonts/instrument-sans-license.txt", root),
  "utf8",
);
const images = await Promise.all(
  scenes.map(
    async ([file, , , , alt], i) =>
      `<img ${i ? "hidden" : ""} alt="${alt}" src="${await asset("docs/agency-usability/delivery/" + file + ".webp", "image/webp")}">`,
  ),
);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<title>MONOLITH · Agency owner walkthrough</title>
<style>
/* ${license} */
@font-face{font-family:Instrument;src:url(${font})}
*{box-sizing:border-box}
body{--light:#155244;--signal:#95efd0;margin:0;color:#f1fff9;background:radial-gradient(ellipse at 86% 32%,var(--light),transparent 55%),radial-gradient(ellipse at 25% 94%,#0b211e,transparent 50%),#040d0c;font:16px Instrument,Arial,sans-serif}
body[data-scene="0"],body[data-scene="8"]{--light:#49331e;--signal:#ffbb77}
body[data-scene="4"],body[data-scene="6"]{--light:#292949;--signal:#c6bbff}
main{min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;gap:3vh;padding:4vh 4vw;max-width:2150px;margin:auto}
header,footer,.logo,nav{display:flex;align-items:center;gap:14px}
header,footer{justify-content:space-between}
.logo{letter-spacing:.23em;font-size:15px;font-weight:650}
.logo img{width:32px}
small{color:#b3cbc3;text-align:right}
section{display:grid;grid-template-columns:30fr 70fr;align-items:center;gap:3vw}
article{min-width:0}
#eyebrow{font:12px monospace;letter-spacing:.1em;color:var(--signal);text-transform:uppercase;line-height:1.55}
h1{font-size:clamp(35px,4.35vw,94px);font-weight:500;line-height:1.03;letter-spacing:-.055em;text-wrap:balance;margin:.48em 0}
p{font-size:clamp(16px,1.35vw,27px);line-height:1.55;color:#bbd1c9;margin:0}
button{color:inherit;background:#0d211d;border:1px solid #2f5449;border-radius:10px;font:inherit;cursor:pointer;min-height:44px;padding:0 18px}
button:focus-visible{outline:2px solid #ffcc78;outline-offset:3px}
button:hover{border-color:#aefad9}
#next{background:#aaf6da;color:#06251b}
#screen{padding:0;display:block;width:100%;border-radius:1vw;overflow:hidden;cursor:zoom-in;box-shadow:0 32px 95px #000a,0 0 0 8px #bdfae907,inset 0 0 0 1px #fff2}
#screen img{width:100%;max-height:70vh;display:block;object-fit:contain}
#screen img[hidden]{display:none}
#screen.zoom{position:fixed;inset:0;z-index:3;height:100dvh;background:#021210f5;cursor:zoom-out;border:0}
#screen.zoom img{max-height:98dvh}
#screen.zoom:after{content:"Close ×";position:absolute;right:12px;top:10px;background:#011812f5;border:1px solid #84d9b8;padding:10px 15px;border-radius:9px}
nav{flex:1;gap:6px;max-width:660px}
nav button{flex:1;position:relative;padding:0;border:none;background:none}
nav button:after{content:"";position:absolute;top:50%;height:4px;left:0;right:0;border-radius:9px;background:#335149}
nav button[data-visited]:after{background:#6f9488}
nav button[aria-current]:after,nav button:hover:after{background:var(--signal);box-shadow:0 0 16px color-mix(in srgb,var(--signal) 45%,transparent)}
#play{min-width:105px}
@media(min-width:851px){#play{font-variant-numeric:tabular-nums}}
@media(max-width:850px){#play{min-width:0}}
@media(prefers-reduced-motion:no-preference){
#screen:not(.zoom) img{animation:appear .5s ease-out}
@keyframes appear{from{opacity:.3;transform:scale(1.015)}to{opacity:1;transform:none}}
nav[data-timed] button[aria-current]:after{background:#416057}
nav[data-timed] button[aria-current]:before{content:"";position:absolute;z-index:1;top:50%;height:4px;left:0;right:0;border-radius:9px;transform-origin:left;background:var(--signal);animation:progress 10s linear both}
nav:not([data-playing]) button[aria-current]:before{animation-play-state:paused}
@keyframes progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
}
@media(max-width:850px){section{display:flex;flex-direction:column-reverse;justify-content:center;gap:24px}main{padding:18px 5vw}header{gap:8px}.logo{font-size:12px;gap:7px}.logo img{width:23px}small{font-size:11px;max-width:42%}footer{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}nav{grid-column:1/-1;grid-row:1;max-width:none}button{padding:0 8px;font-size:14px}#screen.zoom{overflow:auto}#screen.zoom img{width:max(100%,125vh);max-height:none}#screen.zoom:after{position:fixed}}
</style></head>
<body><main><header><div class="logo"><img alt="" src="${await asset("apps/web/public/mark.svg", "image/svg+xml")}">MONOLITH</div><small>Product captures · Fictional projects and forecasts</small></header>
<section><article aria-live="polite"><div id="eyebrow"></div><h1></h1><p></p></article>
<button id="screen" aria-label="Enlarge product capture" aria-expanded="false">${images.join("")}</button></section>
<footer><button id="play">Play 90s</button><nav aria-label="Scenes"></nav><button id="prev">Previous</button><button id="next">Next →</button></footer></main>
<script>
const scenes=${JSON.stringify(scenes)}, $=s=>document.querySelector(s), screenButton=$('#screen');
const play=$('#play'), nav=$('nav'), duration=10000;
let index=0, timer, started, remaining=duration;
function pause(){
  if(!timer)return;
  clearTimeout(timer);
  remaining=Math.max(0,remaining-(performance.now()-started));
  timer=null;
  nav.removeAttribute('data-playing');
  play.textContent='Resume';
}
function show(i){
  pause();
  remaining=duration;
  nav.removeAttribute('data-timed');
  index=(i+scenes.length)%scenes.length;
  document.body.dataset.scene=index;
  const [,label,title,detail]=scenes[index];
  $('#eyebrow').textContent='0'+(index+1)+' / 09　'+label;$('h1').textContent=title;$('p').textContent=detail;
  [...screenButton.children].forEach((img,j)=>img.hidden=index!==j);
  [...nav.children].forEach((b,j)=>{
    b.toggleAttribute('data-visited',j<index);
    if(j===index)b.setAttribute('aria-current','step');
    else b.removeAttribute('aria-current');
  });
  $('#next').textContent=index===8?'Restart':'Next →';
  play.textContent=index===0?'Play 90s':'Play';
}
function advance(){
  play.textContent='Pause';
  nav.setAttribute('data-timed','');
  nav.setAttribute('data-playing','');
  started=performance.now();
  timer=setTimeout(()=>{
    timer=null;
    if(index===scenes.length-1){
      remaining=0;
      nav.removeAttribute('data-playing');
      nav.removeAttribute('data-timed');
      play.textContent='Replay';
      return;
    }
    show(index+1);
    advance();
  },remaining);
}
scenes.forEach((s,i)=>{const b=document.createElement('button');b.title=s[1];b.setAttribute('aria-label',s[1]);b.onclick=()=>show(i);nav.append(b)});
$('#next').onclick=()=>show(index+1);$('#prev').onclick=()=>show(index-1);
play.onclick=()=>{if(timer)return pause();if(remaining===0)show(0);advance()};
screenButton.onclick=()=>{pause();const zoom=screenButton.classList.toggle('zoom');screenButton.setAttribute('aria-expanded',zoom);screenButton.setAttribute('aria-label',zoom?'Close product capture':'Enlarge product capture');for(const el of [$('footer'),$('article')])el.inert=zoom;screenButton.scrollLeft=0;screenButton.focus()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&screenButton.classList.contains('zoom'))screenButton.click();if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
show(0)
</script></body></html>`;
const output =
  process.argv[2] ?? fileURLToPath(new URL("../MONOLITH-tour.html", root));
await writeFile(output, html);
console.log(output);

/** Build a single-file, offline review from approved synthetic captures only. */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const scenes = [
  [
    "decision-risk",
    "Executive intelligence",
    "Ten days late.",
    "Birch & Reed Law is forecast to finish ten days late, even though delivery costs are £280 under baseline. Who needs to act?",
    "Birch & Reed Law shows a late release and positive forecast profit.",
  ],
  [
    "operations-queue",
    "Review queue",
    "One decision, three handoffs.",
    "The discovery brief is waiting for review. Follow the links into scope, positioning and sitemap to see which teams still need an answer.",
    "The Discovery brief is linked to three dependent stages in My Work.",
  ],
  [
    "shared-capacity",
    "Schedule simulation",
    "What if reviews happened today?",
    "Try same-day reviews with three producer hours a day. Birch moves from ten days late to three days early. The other two forecasts move too. Nothing is rescheduled.",
    "The trial calendar shows revised release dates beside the shared bookings.",
  ],
  [
    "shared-commercial",
    "Project economics",
    "Where does £3,020 go?",
    "Of the £6,400 fee, Production accounts for £1,080 in labour. The project forecasts £3,380 in profit. Waiting for sign-off adds no billable effort to this model.",
    "The cost diagram shows the Production department selected and 18 hours of work.",
  ],
  [
    "palette-tools",
    "Brand studio",
    "Start with a direction.",
    "For Eastmere Arts, compare the identity on a website and stationery. Tune the palette, check text contrast and bring the signed colours into the website brief.",
    "Eastmere Arts brand study with a headline, palette and contrast check.",
  ],
  [
    "editorial-variants",
    "Copy studio · Practice",
    "Would you promise “always”?",
    "In the Willow exercise, keep the original and try a more precise line beside the page proof. Check wording across pages before applying a change.",
    "The Willow Advisory editor compares a pinned promise with a revised invitation.",
  ],
  [
    "saved-website",
    "Website production",
    "Review the actual pages.",
    "In a separate test project, the approved direction and copy become a website proof. A failed check sends the work back. Release requires a reviewed build and a human decision.",
    "Saved Willow Advisory website proof with the approved headline and colours.",
  ],
  [
    "decision-profit",
    "Scope review",
    "One more revision?",
    "Eastmere has £1,190 in forecast profit. The client asks for another round of copy. At £60 an hour, how much can the team absorb?",
    "Eastmere Arts shows a forecast margin of 30.9 percent before extra hours.",
  ],
  [
    "decision-loss",
    "Profit simulation",
    "The twentieth hour.",
    "Nineteen more hours leave £50. Twenty turn the job into a £10 loss. Before saying yes, agree a smaller revision or quote for the extra work.",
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
body{margin:0;color:#f1fff9;background:radial-gradient(ellipse at 70% 40%,#113d35,transparent 58%),#040d0c;font:16px Instrument,Arial,sans-serif}
main{min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;gap:3vh;padding:4vh 4vw;max-width:2150px;margin:auto}
header,footer,.logo,nav{display:flex;align-items:center;gap:14px}
header,footer{justify-content:space-between}
.logo{letter-spacing:.23em;font-size:15px;font-weight:650}
.logo img{width:32px}
small{color:#b3cbc3;text-align:right}
section{display:grid;grid-template-columns:30fr 70fr;align-items:center;gap:3vw}
article{min-width:0}
#eyebrow{font:12px monospace;letter-spacing:.1em;color:#95efd0;text-transform:uppercase;line-height:1.55}
h1{font-size:clamp(35px,4.35vw,94px);font-weight:500;line-height:1.03;letter-spacing:-.055em;margin:.48em 0}
p{font-size:clamp(16px,1.35vw,27px);line-height:1.55;color:#bbd1c9;margin:0}
button{color:inherit;background:#0d211d;border:1px solid #2f5449;border-radius:10px;font:inherit;cursor:pointer;min-height:44px;padding:0 18px}
button:focus-visible{outline:2px solid #ffcc78;outline-offset:3px}
button:hover{border-color:#aefad9}
#next{background:#aaf6da;color:#06251b}
#screen{padding:0;display:block;width:100%;border-radius:1vw;overflow:hidden;cursor:zoom-in;box-shadow:0 24px 75px #0007}
#screen img{width:100%;max-height:70vh;display:block;object-fit:contain}
#screen img[hidden]{display:none}
#screen.zoom{position:fixed;inset:0;z-index:3;height:100dvh;background:#021210f5;cursor:zoom-out;border:0}
#screen.zoom img{max-height:98dvh}
#screen.zoom:after{content:"Close ×";position:absolute;right:12px;top:10px;background:#011812f5;border:1px solid #84d9b8;padding:10px 15px;border-radius:9px}
nav{flex:1;gap:6px;max-width:660px}
nav button{flex:1;position:relative;padding:0;border:none;background:none}
nav button:after{content:"";position:absolute;top:50%;height:4px;left:0;right:0;border-radius:9px;background:#335149}
nav button[aria-current],nav button:hover{background:#12453845}
nav button[aria-current]:after,nav button:hover:after{background:#a5fadb}
@media(prefers-reduced-motion:no-preference){#screen img{animation:appear .38s ease-out}@keyframes appear{from{opacity:.5}to{opacity:1}}}
@media(max-width:850px){section{display:flex;flex-direction:column-reverse;justify-content:center;gap:24px}main{padding:18px 5vw}header{gap:8px}.logo{font-size:12px;gap:7px}.logo img{width:23px}small{font-size:11px;max-width:42%}footer{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}nav{grid-column:1/-1;grid-row:1;max-width:none}button{padding:0 8px;font-size:14px}#screen.zoom{overflow:auto}#screen.zoom img{width:max(100%,125vh);max-height:none}#screen.zoom:after{position:fixed}}
</style></head>
<body><main><header><div class="logo"><img alt="" src="${await asset("apps/web/public/mark.svg", "image/svg+xml")}">MONOLITH</div><small>Product captures · Fictional projects and forecasts</small></header>
<section><article aria-live="polite"><div id="eyebrow"></div><h1></h1><p></p></article>
<button id="screen" aria-label="Enlarge product capture" aria-expanded="false">${images.join("")}</button></section>
<footer><button id="play">Play 90s</button><nav aria-label="Scenes"></nav><button id="prev">Previous</button><button id="next">Next →</button></footer></main>
<script>
const scenes=${JSON.stringify(scenes)}, $=s=>document.querySelector(s), screenButton=$('#screen');
let index=0, timer;
function stop(){clearInterval(timer);timer=null;$('#play').textContent=index===0?'Play 90s':'Play'}
function show(i){
index=(i+scenes.length)%scenes.length;
const [,label,title,detail]=scenes[index];
$('#eyebrow').textContent='0'+(index+1)+' / 09　'+label;$('h1').textContent=title;$('p').textContent=detail;
[...screenButton.children].forEach((img,j)=>img.hidden=index!==j);
[...$('nav').children].forEach((b,j)=>j===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
$('#next').textContent=index===8?'Restart':'Next →';
if(!timer)stop()
}
function go(i){stop();show(i)}
scenes.forEach((s,i)=>{const b=document.createElement('button');b.title=s[1];b.setAttribute('aria-label',s[1]);b.onclick=()=>go(i);$('nav').append(b)});
$('#next').onclick=()=>go(index+1);$('#prev').onclick=()=>go(index-1);
$('#play').onclick=()=>{if(timer)return stop();if(index===8)show(0);$('#play').textContent='Pause';timer=setInterval(()=>index===8?stop():show(index+1),10000)};
screenButton.onclick=()=>{stop();const zoom=screenButton.classList.toggle('zoom');screenButton.setAttribute('aria-expanded',zoom);screenButton.setAttribute('aria-label',zoom?'Close product capture':'Enlarge product capture');for(const el of [$('footer'),$('article')])el.inert=zoom;screenButton.scrollLeft=0;screenButton.focus()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&screenButton.classList.contains('zoom'))screenButton.click();if(e.key==='ArrowRight')go(index+1);if(e.key==='ArrowLeft')go(index-1)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
show(0)
</script></body></html>`;
const output =
  process.argv[2] ?? fileURLToPath(new URL("../MONOLITH-tour.html", root));
await writeFile(output, html);
console.log(output);

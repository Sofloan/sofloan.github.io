(()=>{
const root=document.getElementById('wlv-vern'),q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
const sources=["viewfinder.webp?v=lake"],icons={"3":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path fill='currentColor' fill-rule='evenodd' d='M10 14H54V50H10ZM12 20H52V44H12ZM14 16h4v2h-4ZM22 16h4v2h-4ZM30 16h4v2h-4ZM38 16h4v2h-4ZM46 16h4v2h-4ZM14 46h4v2h-4ZM22 46h4v2h-4ZM30 46h4v2h-4ZM38 46h4v2h-4ZM46 46h4v2h-4Z'/><circle cx='17' cy='26' r='0.3' fill='var(--signal)'/><circle cx='17' cy='32' r='0.6799999999999999' fill='var(--signal)'/><circle cx='17' cy='38' r='1.06' fill='var(--signal)'/><circle cx='23' cy='26' r='0.6799999999999999' fill='var(--signal)'/><circle cx='23' cy='32' r='1.06' fill='var(--signal)'/><circle cx='23' cy='38' r='1.4400000000000002' fill='var(--signal)'/><circle cx='29' cy='26' r='1.06' fill='var(--signal)'/><circle cx='29' cy='32' r='1.4400000000000002' fill='var(--signal)'/><circle cx='29' cy='38' r='1.82' fill='var(--signal)'/><circle cx='35' cy='26' r='1.4400000000000002' fill='var(--signal)'/><circle cx='35' cy='32' r='1.82' fill='var(--signal)'/><circle cx='35' cy='38' r='2.1999999999999997' fill='var(--signal)'/><circle cx='41' cy='26' r='1.82' fill='var(--signal)'/><circle cx='41' cy='32' r='2.1999999999999997' fill='var(--signal)'/><circle cx='41' cy='38' r='2.58' fill='var(--signal)'/><circle cx='47' cy='26' r='2.1999999999999997' fill='var(--signal)'/><circle cx='47' cy='32' r='2.58' fill='var(--signal)'/><circle cx='47' cy='38' r='2.85' fill='var(--signal)'/></svg>","4":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path fill='currentColor' fill-rule='evenodd' d='M10 16h44v32h-44Z M12 18h40v28h-40Z'/><rect x='18' y='18' width='2' height='28' fill='currentColor'/><rect x='44' y='18' width='2' height='28' fill='currentColor'/><defs><clipPath id='t1'><rect x='12' y='18' width='6' height='28' fill='currentColor'/><rect x='46' y='18' width='6' height='28' fill='currentColor'/></clipPath></defs><g clip-path='url(#t1)'><path d='M-22 0l-64 64M-15 0l-64 64M-8 0l-64 64M-1 0l-64 64M6 0l-64 64M13 0l-64 64M20 0l-64 64M27 0l-64 64M34 0l-64 64M41 0l-64 64M48 0l-64 64M55 0l-64 64M62 0l-64 64M69 0l-64 64M76 0l-64 64M83 0l-64 64M90 0l-64 64M97 0l-64 64M104 0l-64 64M111 0l-64 64M118 0l-64 64M125 0l-64 64M132 0l-64 64M139 0l-64 64M146 0l-64 64M153 0l-64 64M160 0l-64 64M167 0l-64 64M174 0l-64 64M181 0l-64 64M188 0l-64 64M195 0l-64 64' stroke='var(--signal)' stroke-width='2.6' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/></g></svg>","5":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path d='M11 40V15H43M17 46V21H49' stroke='currentColor' stroke-width='2.4' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/><path fill='currentColor' fill-rule='evenodd' d='M22 26h32v24h-32Z M24.5 28.5h27v19h-27Z'/><defs><clipPath id='t2'><path fill='currentColor' fill-rule='evenodd' d='M26 30H46L30 46H26Z'/></clipPath></defs><g clip-path='url(#t2)'><path d='M-24 0l-64 64M-18 0l-64 64M-12 0l-64 64M-6 0l-64 64M0 0l-64 64M6 0l-64 64M12 0l-64 64M18 0l-64 64M24 0l-64 64M30 0l-64 64M36 0l-64 64M42 0l-64 64M48 0l-64 64M54 0l-64 64M60 0l-64 64M66 0l-64 64M72 0l-64 64M78 0l-64 64M84 0l-64 64M90 0l-64 64M96 0l-64 64M102 0l-64 64M108 0l-64 64M114 0l-64 64M120 0l-64 64M126 0l-64 64M132 0l-64 64M138 0l-64 64M144 0l-64 64M150 0l-64 64M156 0l-64 64M162 0l-64 64' stroke='var(--signal)' stroke-width='2.55' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/></g></svg>","7":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path d='M24 14H14V24M40 14H50V24M14 40V50H24M50 40V50H40' stroke='currentColor' stroke-width='3' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/><path d='M32 20V25M32 39V44M20 32H25M39 32H44' stroke='currentColor' stroke-width='2.5' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/><rect x='28' y='28' width='8' height='8' fill='var(--signal)'/></svg>","8":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path d='M11 25Q32 5 53 25M17 31Q32 17 47 31' stroke='currentColor' stroke-width='3' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/><path d='M23 37Q32 29 41 37' stroke='var(--signal)' stroke-width='3' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/><circle cx='32' cy='44' r='3.55' fill='var(--signal)'/></svg>","9":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path d='M12 17L26 22V42L12 47ZM52 17L38 22V42L52 47Z' stroke='currentColor' stroke-width='2.5' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/><rect x='31' y='13' width='2' height='6' fill='currentColor'/><rect x='31' y='21' width='2' height='6' fill='currentColor'/><rect x='31' y='29' width='2' height='6' fill='currentColor'/><rect x='31' y='37' width='2' height='6' fill='currentColor'/><rect x='31' y='45' width='2' height='6' fill='currentColor'/><defs><clipPath id='t4'><path fill='currentColor' fill-rule='evenodd' d='M50.75 18.8L39.25 22.9V41.1L50.75 45.2Z'/></clipPath></defs><g clip-path='url(#t4)'><path d='M-23 0l-64 64M-16 0l-64 64M-9 0l-64 64M-2 0l-64 64M5 0l-64 64M12 0l-64 64M19 0l-64 64M26 0l-64 64M33 0l-64 64M40 0l-64 64M47 0l-64 64M54 0l-64 64M61 0l-64 64M68 0l-64 64M75 0l-64 64M82 0l-64 64M89 0l-64 64M96 0l-64 64M103 0l-64 64M110 0l-64 64M117 0l-64 64M124 0l-64 64M131 0l-64 64M138 0l-64 64M145 0l-64 64M152 0l-64 64M159 0l-64 64M166 0l-64 64M173 0l-64 64M180 0l-64 64M187 0l-64 64M194 0l-64 64' stroke='var(--signal)' stroke-width='2.7' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/></g></svg>","10":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path fill='currentColor' fill-rule='evenodd' d='M10 19H31V21.5H12.5V42.5H24V45H10Z M41 19H50V45H34V42.5H47.5V21.5H41Z'/><rect x='52' y='26' width='3' height='12' fill='currentColor'/><path fill='var(--signal)' fill-rule='evenodd' d='M35 16L22 34H30L26 48L42 28H33L39 16Z'/><defs><clipPath id='t5'><rect x='14' y='24' width='6' height='16' fill='currentColor'/></clipPath></defs><g clip-path='url(#t5)'><path d='M-22 0l-64 64M-16 0l-64 64M-10 0l-64 64M-4 0l-64 64M2 0l-64 64M8 0l-64 64M14 0l-64 64M20 0l-64 64M26 0l-64 64M32 0l-64 64M38 0l-64 64M44 0l-64 64M50 0l-64 64M56 0l-64 64M62 0l-64 64M68 0l-64 64M74 0l-64 64M80 0l-64 64M86 0l-64 64M92 0l-64 64M98 0l-64 64M104 0l-64 64M110 0l-64 64M116 0l-64 64M122 0l-64 64M128 0l-64 64M134 0l-64 64M140 0l-64 64M146 0l-64 64M152 0l-64 64M158 0l-64 64M164 0l-64 64' stroke='currentColor' stroke-width='2.7' fill='none' stroke-linecap='butt' stroke-linejoin='miter'/></g></svg>","14":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 -4 64 64'> <path fill='none' stroke='currentColor' stroke-width='3' stroke-linejoin='miter' d='M8 32 21 20H43L56 32 43 44H21Z'/> <path fill='currentColor' d='M30 25h4v5h5v4h-5v5h-4v-5h-5v-4h5Z'/> <path fill='none' stroke='var(--signal)' stroke-linecap='butt' stroke-width='3' d='M19 11l4 5m9-7v7m13-5-4 5'/> </svg>","15":"<svg xmlns='http://www.w3.org/2000/svg' aria-hidden='true' viewBox='0 0 64 64'><path d='M33 10H45L33 27H46L20 54L28 35H16Z' fill='currentColor'/><path stroke-width='3' stroke='var(--signal)' fill='none' d='M12 15l7 7M10 26h6M46 41l6 6M49 37h6'/></svg>"};
const photos=sources.map(uri=>{const img=new Image();img.src=uri;return img});
const view=q('.view'),pad=q('.ground'),strip=q('.strip'),glass=q('.glass'),dest=q('.image'),ic=n=>'<span class="ico">'+icons[n]+'</span>',right='<i class="arrow"></i>';
const modes=['Standard','Macro'],portraits=[[165,222,189,226],[518,195,498,202]],names=['S/S','ISO','EV'],steps=[[0,8,10,13,15,20,25,30,40,50,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000],[0,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400],Array.from({length:13},(_,j)=>(j-6)/3)];
const base=()=>({scene:0,film:0,ss:16,iso:4,ev:6,pt:[180,213],face:false,subject:0,focus:4,tracking:false,lens:true,anchor:[.97,.97],peak:0,high:false,low:false,hist:true,info:true,grid:false,selected:1});
const profiles=[base(),{...base(),ss:22,iso:4}];
let mode=0,s=profiles[0],page='home',key=1,held=false,shots=0,alertId,flash=false,armed=false,boost=false,armTimer,gesture=null;
const sight={bevel:5,size:54,contrast:72,stroke:3};
const design=Object.freeze({width:155,size:152,color:'#ff5239',edge:'bevel',shade:36,textSize:12});
let format=9,feedbackUntil=0,fadeData=0;
function exposeData(){
 if(s.info||page!=='home')return;
 feedbackUntil=Date.now()+1650;clearTimeout(fadeData);
 fadeData=setTimeout(()=>{if(!s.info&&Date.now()>=feedbackUntil){hud();showAids()}},1660)
}
const cropName=()=>formatLabels[format],wide=()=>640,high=()=>480,factY=()=>1,factX=()=>640/wide();
function crop(){
 const ratio=cropName()==='Full'?wide()/high():cropName().split(':').map(Number).reduce((a,b)=>a/b);
 const w=Math.min(wide(),high()*ratio),h=Math.min(high(),wide()/ratio);
 return {x:(wide()-w)*factX()/2,y:(high()-h)/2,w:w*factX(),h}
}
function limitPoint(x,y){
 const c=crop();return [clip(x,c.x+1,639-c.x),clip(y,c.y+1,479-c.y)]
}
function rawPoint(x,y){
 return [(mir===2?1-x:x)*640,(mir===1?1-y:y)*480]
}
const subjectPt=i=>limitPoint(...portraits[i]);
const clip=(v,l,h)=>Math.max(l,Math.min(v,h)),str=v=>v>0?'+'+v.toFixed(1):v.toFixed(1).replace('-','−'),nudge=k=>k===0?'ss':k===1?'iso':'ev';
// All exposure labels share one baseline. The red patterns are outside the text flow.
const patterns=[
  Array.from({length:6},(_,i)=>'<path d="M'+i*5+' 6l3-6h2l-3 6Z"/>').join(''),
  Array.from({length:7},(_,i)=>[1.6,5.25].map(y=>'<circle cx="'+(1.5+i*4.45)+'" cy="'+y+'" r="'+(.7+i*.125)+'"/>').join('')).join(''),
  Array.from({length:7},(_,i)=>'<rect x="'+(1+i*4.45)+'" y="1" width="2.15" height="2.15"/>').join('')
];
const cycleLabel=k=>'<span class="cycleLabel">'+(k===0?'S<span>/</span>S':names[k])+'<svg aria-hidden="true" viewBox="0 0 30 7" preserveAspectRatio="none">'+patterns[k]+'</svg></span>';
const anchorName=()=>s.anchor.map(n=>Math.round(n*100)+'%').join(' / ');
const lensName=()=>s.lens?'On':'Off',pNames=['Off','Low','Standard','High'];
const tag=q('.state'),box=q('.aim'),other=q('.secondary'),read=q('.reading'),letter=q('.noti'),power=q('.power');
const autoOff=()=>s.ss!==0&&s.iso!==0;
function actual(){
 let v=steps[0][s.ss],iso=steps[1][s.iso],comp=autoOff()?0:steps[2][s.ev],baseLight=200;
 if(armed)return [10,iso||800,(iso||800)/800*.18];
 if(!v&&!iso){v=250;iso=baseLight}
 if(!v)v=clip(Math.round(250*iso/baseLight/Math.pow(2,comp)),8,10000);
 else if(!iso)iso=clip(Math.round(baseLight*v/250*Math.pow(2,comp)),100,6400);
 else if(s.ss===0&&s.iso===0)iso=clip(Math.round(iso*Math.pow(2,comp)),100,6400);
 return [v,iso,clip((iso/baseLight)*250/v,.02,6)]
}
function val(i){return i===0?'1/'+actual()[0]:i===1?String(actual()[1]):(autoOff()||armed?'—':str(steps[2][s.ev]))}
function auto(i){return i!==2&&!s[nudge(i)]&&!armed}
function toast(txt,ms=1450){
 clearTimeout(alertId);letter.textContent=txt;
 if(txt&&ms){
  if(!qActive()&&!asleep)showAids();
  alertId=setTimeout(()=>{letter.textContent=''},ms)
 }
}
const button=(k,label,cls='',a='',disabled=false,extra='')=>'<button data-k="'+k+'" class="'+cls+'" '+(a?'aria-label="'+a+'"':'')+(disabled?' disabled':'')+' '+extra+'>'+label+'</button>';

const title=t=>'<div class="railname"><span>'+t+'</span></div>';

const toggle=q('.menuToggle'),toggleLabel=q('.toggleLabel');

const qpane=q('.qbody');
// Original luminance-to-RGB looks for the monochrome preview. Keep the existing eight indices stable.
const looks=[
 ['Silver Mist', 3,'15191c 555c61 9fa7aa d4d9d7 f8f8f2'],
 ['Carbon',10,'020304 131516 656565 cfcfca fffffb'],
 ['Warm Paper',6,'1d1814 504235 958370 d8c7ab fff7df'],
 ['Cyanotype',4,'010d24 002d55 1c638d 8bb7c8 f2f0db'],
 ['Copper',5,'140b0b 572219 af5532 eca863 fff4d7'],
 ['Glacier',2,'05131d 123746 49878b b6d7cd f5fff8'],
 ['Selenium',7,'0f0b14 3a3140 807888 cbc7d1 fcf8f8'],
 ['Olive Print',6,'10150c 353f29 84875d cdc797 f9f2da'],
 ['Rose IR',2,'110e19 382035 96556c e99eaa fff3ec'],
 ['Nightfall',4,'040616 171945 494481 b296bb ffd9bd'],
 ['Polar Gold',3,'051828 1a4a60 73888d e5bd7f fff6cd'],
 ['Rust & Ice',6,'121828 234357 95a09a da8368 ffebbd'],
 ['High Key',2,'191a1b 8b8b8b d4d4d4 f6f6f6 ffffff'],
 ['Ink Wash',7,'0b0b0b 171919 313636 8e9595 f7f4ed'],
 ['Red Filter',4,'070606 370909 921611 ea3b27 ffd9b5'],
 ['Negative',5,'fffaf0 bdd1cd 698390 2b3545 06070a']
].map(([name,grain,ramp])=>({name,grain,stops:ramp.split(' ').map(hex=>hex.match(/../g).map(c=>parseInt(c,16)))}));
const originals=['Neutral','Ilford Delta 400','Ilford HP5','Kodak Tri-X 400','Blue Chrome','Redscale','Fuji Pro 400H','Halation'];
const films=originals.concat(looks.map(l=>l.name)),grains=[0,5,16,12,4,9,4,6].concat(looks.map(l=>l.grain));
const filmCols=4;
const titlesQ=['Capture','UI mode','Focus','Display','Film / LUT','Format','Orientation','Wi-Fi','Charging','Dial'];
const symbols=[5,'mode',7,'hist',3,4,9,8,10,'dial'];
const glyphs={
 dial:'<path d="M12 9H34M12 17H25M12 47H25M12 55H34M40 9H52M40 55H52"/><path fill="var(--signal)" stroke="none" d="M9 24H49L55 30V40H9L15 32Z"/><path stroke="#181a1b" d="M23 32H41"/>',
 hist:'<path d="M9 49H55M14 44V33M19 44V20M24 44V12M29 44V26M34 44V34M39 44V29"/><path stroke="var(--signal)" d="M44 44V21M49 44V29M54 44V35"/>',
 mode:'<path d="M8 14H56V50H8ZM41 14V50M41 32H56"/><path stroke="var(--signal)" d="M14 40L20 24M21 40L27 24M28 40L34 24"/>'};
function iconQ(sym){return icons[sym]?ic(sym):'<span class="ico"><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8">'+glyphs[sym]+'</svg></span>'}
const multiNames=['Single','Long exposure','Brenizer 5','Brenizer 6','Brenizer 9','HD video','4K video'];
const focusTypes=['Off','Focus Peaking','Rangefinder','Focus Box','Focus Point','Face Detect','Object Track','Peaking Only'];
const formatLabels=['16:9','3:2','3:1','4:3','5:4','1:1','3:4','4:5','9:16','Full'];
let qIndex=1,idx=1,section=-1,notes='',wifi=false,powerSave=false,asleep=false,mir=0,multi=0,sequence=0,ghost=null,double=false;
const qActive=()=>page==='q',busy=()=>!!(sequence||ghost),stepIndex=i=>armed&&i===1&&!s.iso?10:s[nudge(i)];
const historyStack=[];
const channels=()=>armed?[1]:autoOff()?[1,0]:[1,0,2];
const nextChannel=()=>{const order=channels();return order[(order.indexOf(key)+1)%order.length]};
const panelName=sec=>sec<0?'Menu':titlesQ[sec];
function cyl(){
 const dots=[1,0,2].map(i=>'<i class="'+(key===i?'sel':!channels().includes(i)?'idle':'')+'"></i>').join('');
 return button('cycle',cycleLabel(key)+'<span class="dots" aria-hidden="true">'+dots+'</span>','cycle',names[key]+' · switch to '+names[nextChannel()])
}
function hud(){
 const picked=page==='home';
 const showNumbers=s.info||feedbackUntil>Date.now();
 read.querySelector('.numbers').hidden=!showNumbers;
 read.hidden=held||!showNumbers&&!s.hist;
 read.querySelector('canvas').hidden=!s.hist;
 read.querySelector('.numbers').innerHTML=names.map((name,i)=>{
  const locked=i===2&&(armed||autoOff());
  const selected=picked&&key===i&&!locked;
  return '<span class="readingval'+(selected?' active':'')+(locked?' locked':'')+'"><small>'+name+(auto(i)?' <em aria-label="Auto">A</em>':'')+'</small><span>'+val(i)+'</span></span>'
 }).join('');
}
function battery(){
 const powerId=Number(wifi)+2*Number(powerSave);
 if(power.dataset.set!==String(powerId)){
  power.dataset.set=powerId;
  power.innerHTML='<span class="meter"><i class="batt" aria-hidden="true"></i><span class="percent">76%</span></span>'+(wifi?icons[8]:'')+(powerSave?'<span class="eco">ECO</span>':'');
  power.setAttribute('aria-label','Battery 76%'+(powerSave?', power saving':'')+(wifi?', Wi-Fi on':''))
 }
 power.hidden=asleep;
}
function curve(k,x){
 const t=clip(x/255,0,1),v=2*t-1;
 if(k===1)return (6+244*(t+.045*v*(1-v*v)));
 if(k===2)return (10+234*(t+.125*v*(1-v*v)));
 if(k===3)return 255*clip((t-.5)*1.32+.465+.095*v*(1-v*v),0,1);
 if(k===4)return 255*clip(t*1.1-.055,0,1);
 if(k===5)return 255*Math.pow(t,.83);
 if(k===6)return 17+228*Math.pow(t,.88);
 if(k===7)return 255*clip(1.17*t-.08,0,1);
 return x
}
const colorTables=films.map((n,k)=>Array.from({length:256},(_,x)=>{
 const look=looks[k-originals.length];
 if(look){
   const stops=look.stops,u=x*(stops.length-1)/255,i=Math.min(Math.floor(u),stops.length-2);
   return stops[i].map((c,j)=>c+(stops[i+1][j]-c)*(u-i))
 }
 const a=curve(k,x),m=Math.min(1,a/56,Math.max(0,(255-a)/74));
 return k===4?[a-14*m,a-2*m,a+23*m]:k===5?[a*1.21+6,a*.8,a*.57]:k===6?[a-7*m,a+5*m,a+2*m]:k===7?[a+Math.max(0,a-135)*.47,a*.97,a*.925]:[a,a,a]
}));
function paintFilm(p,k,scale=1){
 if(!k)return;
 const table=colorTables[k],gr=grains[k]*scale;
 let seed=903;
 for(let i=0;i<p.length;i+=4){
  const tri=table[p[i]],noise=gr*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5);
  p[i]=tri[0]+noise;p[i+1]=tri[1]+noise;p[i+2]=tri[2]+noise;
 }
}
let thumbsKey='',thumbs=[];
const thumbWidth=224;
function paintThumbnails(){
 const img=photos[s.scene];if(!img.naturalWidth)return;
 const stamp=[s.scene,format,actual()[2],mode===1&&boost,mir].join('_');
 if(thumbsKey!==stamp){
  thumbsKey=stamp;thumbs=[];
  const tmp=document.createElement('canvas');tmp.width=thumbWidth;tmp.height=Math.round(thumbWidth*high()/wide());
  const c=ctx(tmp),gain=Math.pow(actual()[2],.48);
  c.filter='brightness('+gain*(mode===1&&boost?Math.min(3.1,Math.max(1,1/gain)):1)+')';
  c.drawImage(img,0,0,tmp.width,tmp.height);
  const src=c.getImageData(0,0,tmp.width,tmp.height);
  thumbs=films.map((_,i)=>{const t=new ImageData(src.data.slice(),tmp.width,tmp.height);paintFilm(t.data,i);return t})
 }
 all('.filmgrid canvas').forEach((el,i)=>{el.width=thumbWidth;el.height=thumbs[i].height;ctx(el).putImageData(thumbs[i],0,0)})
}
function formatTo(to){
 if(armed)return;
 format=to;
 for(const profile of profiles)profile.pt=limitPoint(...profile.pt)
}
const entry=(name,run,lit=false,off=false,kind='choice',value='')=>({name,run,lit,off,kind,value});
const toggleEntry=(name,on,run,off=false)=>entry(name,run,!!on,off,'switch',on?'ON':'OFF');
const toggleItem=(name,k,off=false)=>toggleEntry(name,s[k],()=>{s[k]=!s[k];if(k==='info')feedbackUntil=0},off);
function focusType(i){
 s.focus=i;s.face=i===5;s.peak=i===1||i===7?2:0;
 if(s.face&&s.scene===2){s.subject=0;s.pt=subjectPt(0)}
 if([0,1,2,3,7].includes(i))s.pt=[320,240];
 if(i===6)s.tracking=false
}
function capture(j){
 if(j===-2&&ghost){toLive();return}
 double=j===-2;flash=j===-1;multi=Math.max(0,j);
 sequence=0;ghost=null;
 if(flash&&mode!==1){choose(1);flash=true}
 toLive()
}
function optionsQ(j){
 const accept=fn=>()=>{fn();toLive()};
 if(j===0){
   const cap=(name,i)=>entry(name,()=>capture(i),i===-2?double:i===-1?flash:multi===i&&!double&&!flash,armed||!!ghost&&i!==0&&i!==-2);
   return [
    cap('Single',0),cap('Double exposure',-2),cap('Long exposure',1),cap('Flash Sync',-1),
    ...[2,3,4,5,6].map(i=>cap(multiNames[i],i))
   ]
 }
 if(j===1)return modes.map((name,i)=>entry(name,()=>choose(i),mode===i));
 if(j===2){
   const list=focusTypes.map((name,i)=>entry(name,()=>{if(s.focus===i){toLive();return}focusType(i)},s.focus===i));
   if(s.face)list.push(entry('Next face',accept(()=>target(...subjectPt(1-s.subject))),false,s.scene!==2,'action'));
   else if(s.focus===4||s.focus===6)list.push(entry('Position X / Y',()=>{remember();page='xy';reveal()},false,false,'action'));
   return list
 }
 if(j===3)return [toggleItem('Loupe','lens',armed),toggleItem('Histogram','hist'),toggleItem('Exposure data','info'),toggleItem('Grid','grid'),toggleItem('Highlight zebras','high'),toggleItem('Shadow zebras','low')];
 if(j===4)return films.map((f,i)=>entry(f,()=>{s.film=i;qBack()},s.film===i));
 if(j===5)return formatLabels.map((label,i)=>entry(label,accept(()=>formatTo(i)),format===i,armed));
 if(j===6)return ['Normal','Vertical flip','Horizontal mirror'].map((name,i)=>entry(name,accept(()=>{mir=i}),mir===i));
 if(j===7)return [toggleEntry('Wi-Fi',wifi,()=>{wifi=!wifi})];
 if(j===9)return [
   ...['Fine','Standard','Fast'].map((name,v)=>entry(name,()=>{preference.speed=v;clickTick(true)},preference.speed===v)),
   toggleEntry('Dial clicks',preference.sound,()=>{preference.sound=!preference.sound;if(preference.sound){primeTick();clickTick(true)}}),
   toggleEntry('Glass reflection',preference.glint,()=>{preference.glint=!preference.glint})
 ];
 if(j===8)return [
   toggleEntry('Power saving',powerSave,()=>{powerSave=!powerSave}),
   entry('Sleep',()=>{asleep=true;toLive()},false,armed||busy(),'action')
 ];
 return []
}
function blocked(j){return (armed&&[0,1,2,5,8].includes(j))||(busy()&&([1,5,8].includes(j)||j===0&&!double))}
function currentQ(){return section<0?titlesQ.length:optionsQ(section).length}
function remember(){
 if(qActive())historyStack.push({section,idx});
}
function openQ(j=-1){
 if(qActive())remember();else historyStack.length=0;
 toast('');feedbackUntil=0;
 notes='';page='q';section=j;
 if(j<0)idx=qIndex;
 else{
  const choices=optionsQ(j),n=choices.findIndex(o=>o.lit&&!o.off);
  idx=n<0?Math.max(0,choices.findIndex(o=>!o.off)):n
 }
}
function toLive(){
 notes='';section=-1;page='home';historyStack.length=0
}
function qBack(){
 const prev=historyStack.pop();
 if(!prev){toLive();return}
 section=prev.section;page='q';notes='';
 idx=clip(prev.idx,0,currentQ()-1);
 if(section<0)qIndex=idx
}

function runQ(i){
 if(i<0||i>=currentQ())return;
 notes='';idx=i;
 if(section<0){
   qIndex=i;
   if(blocked(i))notes=armed?'Disarm Flash Sync':'Finish the sequence';
   else openQ(i)
 }else{
   const item=optionsQ(section)[idx];
   if(item.off)notes=section===2?'No face detected':armed?'Disarm Flash Sync':'Finish the sequence';
   else item.run()
 }
 refresh()
}
// Browsing moves the cursor only. A tap or OK commits the new LUT.
function showFilm(grid){
 const pitch=(grid.clientHeight+parseFloat(getComputedStyle(grid).rowGap))/2;
 const row=Math.floor(idx/filmCols),top=grid.scrollTop/pitch;
 if(row<top-.01||row>top+1.01)grid.scrollTop=(row<top?row:row-1)*pitch
}
function syncFilm(grid){
 if(!grid.isConnected||!qActive()||section!==4)return;
 const max=grid.scrollHeight-grid.clientHeight;
 const progress=max>0?clip(grid.scrollTop/max,0,1):0;
 grid.parentElement.style.setProperty('--progress',progress);
 grid.parentElement.style.setProperty('--portion',grid.clientHeight/grid.scrollHeight);
 const first=Math.round(progress*(Math.ceil(films.length/filmCols)-2));
 const row=Math.floor(idx/filmCols),next=clip(row,first,first+1)*filmCols+idx%filmCols;
 if(next!==idx)selectQ(Math.min(next,films.length-1),true,false)
}
function selectQ(n,animate=false,follow=true){
 idx=(n+currentQ())%currentQ();if(section<0)qIndex=idx;
 notes='';
 if(animate&&qActive()){
  const els=all('.qmatrix .tile');
  els.forEach((b,i)=>{b.classList.toggle('chosen',idx===i);b.setAttribute('aria-current',String(i===idx))});
  if(section===4&&follow)showFilm(q('.filmgrid'));
  announceMenu()
 }else update()
}
function announceMenu(){
 if(!qActive())return;
 const target=q('.qbody header .track');
 target.classList.toggle('notice',!!notes);
 if(notes)target.textContent=notes;
 else target.innerHTML='<i></i>'+modes[mode];
}
function paintQ(){
 qpane.hidden=q('.menuShade').hidden=!qActive();
 if(!qActive()){qpane.innerHTML='';return}
 const isMain=section<0,isFilm=section===4;
 const list=isMain?titlesQ.map((name,i)=>({name,off:blocked(i)})):optionsQ(section);
 const cols=isMain?5:[3,2,3,3,filmCols,5,3,1,1,3][section],rows=section===9?3:Math.ceil(list.length/cols);
 qpane.dataset.panel=section;
 const breadcrumb=historyStack.map(h=>'<span class="path">'+panelName(h.section)+'</span><i class="slashsep"></i>').join('')+'<span>'+panelName(section)+'</span>';
 const head='<header>'+breadcrumb+'<span class="track" role="status"></span></header>';
 const markup=list.map((t,i)=>{
   const state=t.lit&&t.kind==='choice',sw=t.kind==='switch';
   const code=isMain?iconQ(symbols[i]):isFilm?'<canvas aria-hidden="true"></canvas>':section===7?iconQ(symbols[7]):'';
   const value=sw?'<span class="switchQ" aria-hidden="true">'+t.value+'<i></i></span>':'';
   const label=code+'<span class="titleQ">'+t.name+'</span>'+value+(state&&!isFilm?'<i class="checkedQ" aria-hidden="true"></i>':'');
   const cls='tile'+(i===idx?' chosen':'')+(isMain&&i>=6?' dim':'')+(t.off?' unavailable':'')+(state?' current':'')+(sw?' binary':'');
   const aria=sw?'role="switch" aria-checked="'+!!t.lit+'"':t.kind==='choice'?'aria-pressed="'+!!state+'"':'';
   return button('q'+i,label,cls,t.name+(!sw&&t.value?' · '+t.value:''),false,'data-qi="'+i+'" aria-disabled="'+!!t.off+'" aria-current="'+(i===idx)+'" '+aria)
 }).join('');
 const cls=isMain?'mainQ':isFilm?'filmgrid':'details';
 let extra='';
 if(section===8)extra='<div class="chargeQ"><div><strong>76%</strong><span>On battery</span></div><div class="capacity" role="meter" aria-label="Battery" aria-valuenow="76" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>';
 const matrix='<div role="group" aria-label="'+panelName(section)+'" class="qmatrix '+cls+'" data-set="'+section+'" style="--rows:'+rows+';--cols:'+cols+'">'+markup+'</div>';
 qpane.innerHTML=head+extra+(isFilm?'<div class="filmShelf">'+matrix+'</div>':matrix);
 announceMenu();
 if(isFilm){
   paintThumbnails();
   const grid=q('.filmgrid');
   grid.addEventListener('scroll',()=>syncFilm(grid),{passive:true});
   showFilm(grid);syncFilm(grid)
 }
}
function qrail(){
 const arrow='<svg viewBox="0 0 24 14" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M2 12L12 2L22 12"/></svg>';
 const ticks='<span class="travel" aria-hidden="true"></span>';
 return button('qprev','<span class="endQ">'+arrow+'Previous</span>'+ticks,'step prev','Previous',false,'data-slide="qprev"')+
 button('qok','<span class="thumbQ">OK</span>','yes','OK',false,'data-slide="qok"')+
 button('qnext',ticks+'<span class="endQ">Next'+arrow+'</span>','step next','Next',false,'data-slide="qnext"')
}
qpane.addEventListener('focusin',e=>{const t=e.target.closest('[data-qi]');if(t&&t.matches(':focus-visible')&&+t.dataset.qi!==idx)selectQ(+t.dataset.qi,true)});
qpane.addEventListener('click',e=>{let b=e.target.closest('[data-qi]');if(!b)return;runQ(+b.dataset.qi)});
q('.menuShade').onclick=()=>action('back');
const feedback=q('.echo'),steer=q('.pullMode'),motionPref=matchMedia('(prefers-reduced-motion: reduce)');
let preference={speed:1,sound:false,glint:true},tickContext=null,clickSample,lastClick=-Infinity,tween=0,jogEnd,feedbackEnd,spinValue=null,wheelDelta=0,wheelStamp=0,priorPanel='',priorMode=-1,priorField=-1;
const movingOK=()=>!motionPref.matches;
const motion=(node,frames,time=145,ease='cubic-bezier(.15,.83,.3,1)')=>{
 if(!node||!movingOK()||typeof node.animate!=='function')return;
 node.getAnimations().forEach(a=>a.cancel());return node.animate(frames,{duration:time,easing:ease})
};
function primeTick(){
 if(!preference.sound)return;
 try{
  if(!tickContext){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;tickContext=new C();
   const hz=tickContext.sampleRate;clickSample=tickContext.createBuffer(1,Math.floor(hz*.024),hz);
   const p=clickSample.getChannelData(0);let r=721,last=0;
   for(let j=0;j<p.length;j++){
    const t=j/hz,n=((r=(Math.imul(1664525,r)+1013904223)>>>0)/2147483648-1);
    const tap=(n-last)*Math.exp(-t*1350)*.62+Math.sin(2*Math.PI*1570*t)*Math.exp(-t*530)*.42+Math.sin(2*Math.PI*530*t)*Math.exp(-t*300)*.31;
    p[j]=tap+.24*n*Math.exp(-Math.abs(t-.0045)*1880);last=n
   }
  }
  if(tickContext.state==='suspended')tickContext.resume().catch(()=>{});
 }catch{tickContext=null}
}
function clickTick(strong=false){
 if(!preference.sound||!tickContext||!clickSample||performance.now()-lastClick<29)return;
 lastClick=performance.now();
 try{
  const c=tickContext,node=c.createBufferSource(),a=c.createGain();node.buffer=clickSample;
  node.playbackRate.value=strong?.79:1.04;a.gain.value=strong?.215:.132;
  node.connect(a);a.connect(c.destination);node.start()
 }catch{}
}
const minimum=()=>armed&&key===1?1:0;
const readStep=(i,j)=>i===2?str(steps[i][j]):j===0?'AUTO':i===1?String(steps[i][j]):'1/'+steps[i][j];
const strongStep=(i,j)=>i===2?j%3===0:j===0||j%3===1||j===steps[i].length-1;
function slider(i){
 const level=stepIndex(i),now=auto(i)?'Auto · '+val(i):readStep(i,level);
 const parts='<span class="glasslight"></span><canvas class="scaleInk" width="465" height="'+(mode?792:1008)+'" aria-hidden="true"></canvas><svg class="gateHint" viewBox="0 0 14 14" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><path d="M7 1v11M2 7l5 5 5-5"/></svg>'+
 '<i class="dirKey upKey" aria-hidden="true"></i><i class="dirKey downKey" aria-hidden="true"></i>'+
 '<span class="pointer" aria-hidden="true"><span class="prism"></span><i class="ribs"></i><span class="vernierNum"><span></span></span><i class="phase"></i></span>';
 return button('dial',parts,'vn','Adjust '+names[i],false,'data-slide="dial" role="slider" aria-orientation="vertical" aria-valuemin="'+minimum()+'" aria-valuemax="'+(steps[i].length-1)+'" aria-valuenow="'+level+'" aria-valuetext="'+now+'"')
}
function instrument(){
 const k=key,b=strip.querySelector('.vn');if(!b)return;
 const level=stepIndex(k),v=readStep(k,level),number=b.querySelector('.vernierNum');
 number.className='vernierNum '+(v.length>6?'verylong':v.length>5?'long':v.length>4?'wide':'');
 number.firstElementChild.textContent=v;
 b.querySelector('.downKey').classList.toggle('disabled',level===minimum());
 b.querySelector('.upKey').classList.toggle('disabled',level===steps[k].length-1);
 b.setAttribute('aria-valuenow',level);b.setAttribute('aria-valuetext',auto(k)?'Auto · '+val(k):v);
 const swap=strip.querySelector('.cycle');
 if(swap){
   swap.lastElementChild.lastElementChild.classList.toggle('idle',autoOff());
   swap.setAttribute('aria-label',names[k]+' · switch to '+names[nextChannel()])
 }
 feedback.firstElementChild.textContent=names[k];feedback.lastElementChild.textContent=v;
 feedback.style.setProperty('--echo-y',mode?'27.5%':'35%');
 b.style.setProperty('--gloss',preference.glint?'1':'0');b.style.setProperty('--light',preference.glint?'.56':'0');
}
function tape(pos){
 const b=strip.querySelector('.vn');if(!b)return;
 const cv=b.querySelector('.scaleInk'),c=cv.getContext('2d'),h=mode?264:336,mid=h/2,narrow=root.clientWidth<500;
 c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,155,h);
 const spacing=mode?41:44,range=mid-27;
 const point=v=>mid+range*Math.sin(clip(v*spacing/range,-1.55,1.55));
 const open=minimum(),limit=steps[key].length-1;
 c.save();c.beginPath();c.rect(0,30,155,h-60);c.clip();
 const off=(pos*spacing)%5;
 for(let y=33+off;y<h-31;y+=5){
   const f=Math.max(0,1-Math.pow(Math.abs(y-mid)/(mid-30),2));
   c.fillStyle='rgba(200,206,204,'+(.34*f)+')';c.fillRect(8,y,5,1.1);c.fillStyle='#06070891';c.fillRect(8,y+1.1,5,1.1)
 }
 for(let j=Math.max(open,Math.floor(pos)-6);j<=Math.min(limit,Math.ceil(pos)+6);j++){
   const d=pos-j,g=d*spacing/range,nd=Math.abs(g),y=point(d);
   const major=strongStep(key,j),isAuto=j===0&&key!==2,txt=readStep(key,j);
   if(j<limit){
    for(let sub=1;sub<=3;sub++){
     const l=d-sub*.25,v=point(l);if(Math.abs(l*spacing/range)>1.24||Math.abs(v-mid)<29)continue;
     c.fillStyle='rgba(164,172,174,'+(.37*clip(1.35-Math.abs(l*spacing/range),0,1))+')';
     c.fillRect(24,v,sub===2?11:5,1.1)
    }
   }
   if(nd>1.24||Math.abs(y-mid)<31||y<38||y>h-38)continue;
   c.save();c.translate(0,y);
   c.scale(1,Math.max(.7,1-.28*nd*nd));
   const fade=clip((1.21-nd)/.36,0,1)*clip((Math.min(y,h-y)-38)/9,0,1),adj=clip((Math.abs(y-mid)-32)/9,0,1);
   c.globalAlpha=fade*adj;
   c.fillStyle=major?'#d7dcdb':'#939997';c.fillRect(24,-.75,major?28:18,major?1.9:1.45);
   if(major){c.fillStyle=isAuto?'#ff633f':'#e1e2dd';c.fillRect(56,-1.4,2.8,2.8)}
   c.fillStyle=isAuto?'#ff765a':major?'#fcfcf6':'#bfc4c1';
   const size=(narrow?24:18)+(major?1:0);
   c.font=size+'px VernG, sans-serif';c.textAlign='right';c.textBaseline='middle';
   c.fillText(txt,139,1,77);c.restore();
 }
 c.restore();
 spinValue=pos;
 const last=pos-open,first=limit-pos;
 if(last<1.5||first<1.5){
   const down=last<first,ratio=clip(1-(down?last:first)/1.5,0,1),y=down?h-54:50;
   c.save();c.globalAlpha=.35*ratio;c.fillStyle='#b9bcba';
   c.translate(0,y);c.transform(1,0,-.45,1,0,0);for(let n=0;n<11;n++)c.fillRect(56+n*4,0,1.6,6);c.restore()
 }
}
function uncover(){
 clearTimeout(feedbackEnd);feedback.classList.add('revealed')
}
function refold(ms=215){
 clearTimeout(feedbackEnd);feedbackEnd=setTimeout(()=>feedback.classList.remove('revealed'),ms)
}
function shimmer(b,dir,stop=false){
 const num=b.querySelector('.vernierNum span');
 motion(num,[{transform:'translateY('+(-dir*13)+'%)',opacity:.8},{transform:'translateY(0)',opacity:1}],83);
 if(preference.glint){
   motion(b.querySelector('.ribs'),[{opacity:.22},{opacity:1}],105);
   motion(b.querySelector('.prism'),[{filter:'brightness(1.19)'},{filter:'brightness(1.0)'}],112);
 }
 clickTick(stop||strongStep(key,stepIndex(key)))
}
function settle(from,to,hit=false){
 cancelAnimationFrame(tween);
 const b=strip.querySelector('.vn');if(!b)return;
 if(!movingOK()){tape(to);return}
 const start=performance.now(),length=hit?148:125;
 function frame(now){
  if(!b.isConnected)return;
  const t=clip((now-start)/length,0,1),d=t===1?0:Math.pow(1-t,2.25)*Math.cos(3.2*t);
  tape(to+(from-to)*d);
  if(t<1)tween=requestAnimationFrame(frame)
 }
 tween=requestAnimationFrame(frame);
 if(hit)motion(b.querySelector('.pointer'),[{transform:'translateY(-50%) scale(1,.93)'},{transform:'translateY(-50%) scale(1,1.035)',offset:.52},{transform:'translateY(-50%)'}],150)
}
function drawValue(next,dir,click=true){
 let was=stepIndex(key);
 if(next===was)return;
 change(key,next);instrument();
 if(click)shimmer(strip.querySelector('.vn'),dir);
 schedulePreview();
}
let liveFrame=0;
function schedulePreview(){
 if(liveFrame)return;
 liveFrame=requestAnimationFrame(()=>{liveFrame=0;if(!qActive()){drawBase();showAids()}})
}
function singleStep(direction,absolute=null){
 const b=strip.querySelector('.vn');if(!b||asleep||gesture||held)return;
 const from=stepIndex(key),top=steps[key].length-1,lo=minimum(),goal=clip(absolute??from+direction,lo,top);
 const start=spinValue??from;
 uncover();b.dataset.sense=direction;clearTimeout(jogEnd);
 if(from!==goal){
   drawValue(goal,direction);settle(Math.abs(start-goal)>1.35?goal-direction:start,goal);save()
 }else settle(goal+direction*.16,goal,true);
 refold(290);jogEnd=setTimeout(()=>{if(!gesture)delete b.dataset.sense},155)
}
function startTape(g,e){
 const b=strip.querySelector('.vn');primeTick();cancelAnimationFrame(tween);clearTimeout(jogEnd);
 const v=stepIndex(key),rect=b.getBoundingClientRect(),up=mir===1?-1:1;
 Object.assign(g,{initial:v,prev:g.y,clock:e.timeStamp,val:v,raw:s[nudge(key)],up,origin:rect,rate:0,cap:steps[key].length-1,gate:!armed&&key!==2&&v>1,spin:false,over:0});
 g.bottom=g.gate?1:minimum();
 g.hit=up>0?(g.y-rect.top)/rect.height:(rect.bottom-g.y)/rect.height;
 b.style.setProperty('--fx',clip((e.clientX-rect.left)/rect.width*100,0,100)+'%');
 b.style.setProperty('--fy',g.hit*100+'%');
 b.style.setProperty('--shine',g.hit*83+'%');
 b.classList.add('touch');delete b.dataset.sense;
 tape(v);uncover();exposeData();
 if(!s.info)hud()
}
function dragTape(g,e){
 const b=strip.querySelector('.vn');if(!b)return;
 const diffY=(g.y-e.clientY)*g.up,dy=diffY*(mode?264:336)/g.height;
 if(!g.spin&&Math.abs(diffY)<Math.max(3,4*g.height/(mode?264:336)))return;
 if(!g.spin&&Math.abs(diffY)<Math.abs(g.x-e.clientX)*.62)return;
 const now=e.timeStamp,elapsed=clip(now-g.clock,5,100),delta=(g.prev-e.clientY)*g.up*(mode?264:336)/g.height;
 if(!delta)return;
 g.spin=true;g.prev=e.clientY;g.clock=now;
 const direction=Math.sign(delta);
 if(g.dir&&g.dir!==direction)g.rate=0;
 g.dir=direction;
 const speed=clip((Math.abs(delta)/elapsed-.55)/1.02,0,1);
 g.rate+=(speed-g.rate)*(1-Math.exp(-elapsed/36));
 const stride=[34,24,17][preference.speed];
 const pull=(1+1.05*g.rate)*delta/stride;
 if(g.bottom===0&&key!==2&&stepIndex(key)>1){g.bottom=1;g.gate=true}
 const raw=g.val+pull;
 g.val=clip(raw,g.bottom,g.cap);
 const rim=raw-g.val;
 if(!rim||Math.sign(rim)!==Math.sign(g.over))g.over=0;
 g.over+=rim;
 let v=stepIndex(key);
 if(g.val-v>.565)v=Math.floor(g.val+.435);
 else if(v-g.val>.565)v=Math.ceil(g.val-.435);
 v=clip(v,g.bottom,g.cap);
 const edge=!!g.over;
 b.classList.toggle('gate',g.gate&&g.over<0);
 b.style.setProperty('--travel',Math.min(1,Math.abs(g.over)*.8));
 let frac=clip(g.hit-dy/(mode?264:336),0,1);
 b.style.setProperty('--fy',frac*100+'%');b.style.setProperty('--shine',frac*94+'%');b.dataset.sense=direction;
 if(movingOK()&&preference.glint){
   b.querySelector('.pointer').style.transform='translateY(-50%) skewY('+(direction*Math.min(1.7,.18+g.rate*1.52)).toFixed(2)+'deg)';
 }
 drawValue(v,direction);
 const well=g.val-.057*Math.sin(2*Math.PI*g.val),elastic=.24*Math.tanh(g.over*.76);
 tape(well+elastic);
 if(edge&&!g.atEdge)clickTick(true);
 g.atEdge=edge;
}
function stopTape(g,cancel){
 const b=strip.querySelector('.vn');if(!b)return;
 b.classList.remove('touch','gate');delete b.dataset.sense;
 const glassMark=b.querySelector('.pointer'),old=glassMark.style.transform;
 glassMark.style.transform='';
 if(old&&!cancel&&!g.atEdge)motion(glassMark,[{transform:old},{transform:'translateY(-50%) skewY('+(-g.dir*.38)+'deg)',offset:.54},{transform:'translateY(-50%)'}],150);
 b.style.removeProperty('--shine');
 if(cancel){
   s[nudge(key)]=g.raw;tape(g.initial);instrument();refold(0);schedulePreview();return
 }
 if(!g.spin&&!g.moved&&(g.hit<.36||g.hit>.64)){singleStep(g.hit<.36?1:-1);return}
 const at=stepIndex(key);
 settle(spinValue??at,at,g.atEdge);
 refold(g.gate&&at===1?380:195);
 save();
}
function wheelTape(e){
 if(!e.target.closest('.vn')||e.ctrlKey||e.metaKey||!e.deltaY||asleep||held||gesture)return;
 e.preventDefault();primeTick();
 const now=performance.now(),gap=now-wheelStamp;
 if(gap>145||Math.sign(wheelDelta)!==Math.sign(e.deltaY))wheelDelta=0;
 wheelStamp=now;
 wheelDelta+=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?100:1);
 if(Math.abs(wheelDelta)<30)return;
 const dir=wheelDelta<0?1:-1;wheelDelta=0;
 if(key!==2&&dir<0&&stepIndex(key)===1&&gap<175)return;
 singleStep(dir)
}
function preparePanel(){
 const panel=page==='q'?'q'+section:page,rail=strip.querySelector('.vn');
 if(rail){
   cancelAnimationFrame(tween);instrument();tape(stepIndex(key));
   if(priorField>=0&&key!==priorField){
     motion(rail.querySelector('.scaleInk'),[{transform:'translateX(15%)',opacity:.18},{transform:'translateX(0)',opacity:1}],165);
     motion(rail.querySelector('.vernierNum span'),[{transform:'translateY(70%)',opacity:0},{transform:'translateY(0)',opacity:1}],146);
     motion(strip.querySelector('.dots .sel'),[{transform:'scaleY(.5)'},{transform:'scaleY(1.14)',offset:.64},{transform:'scaleY(1)'}],180)
   }
   if(priorMode!==mode&&priorMode>=0){
    motion(rail,[{opacity:.64,transform:'translateY(4%)'},{opacity:1,transform:'translateY(0)'}],160);
    motion(strip.querySelector('.tool'),[{opacity:0,transform:'scaleY(.75)'},{opacity:1,transform:'scaleY(1)'}],174)
   }
   priorField=key;priorMode=mode
 }
 if(panel!==priorPanel){
   clearTimeout(feedbackEnd);feedback.classList.remove('revealed');
   if(qActive()){
    if(!priorPanel.startsWith('q'))motion(qpane,[{opacity:.35,transform:'translate(-50%,-46%) scale(.968)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],167);
    else motion(q('.qmatrix'),[{opacity:.5,transform:'translateX('+(section<0?'-':'')+'1.45cqw)'},{opacity:1,transform:'translateX(0)'}],130);
   }
   priorPanel=panel
 }
}
function modePull(g,y){
 const dy=(g.y-y)*g.sign;
 const ratio=clip(dy/g.distance,0,1.35);
 if(!g.pulling&&ratio<.08)return;
 g.pulling=true;g.progress=ratio;
 const p=clip(ratio,0,1);
 steer.classList.add('pulling');steer.classList.toggle('crossed',p>=1);
 steer.style.setProperty('--pull',String(p));
 steer.style.setProperty('--reach',String(Math.min(1,ratio*.85)));
 steer.lastElementChild.textContent=modes[1-mode];
 if(g.ready!==(p>=1)&&p>=1)clickTick(true);
 g.ready=p>=1
}
function hidePull(){
 steer.classList.remove('pulling','crossed');steer.style.setProperty('--pull','0')
}

function macroTool(which){
 const light=which==='boost',on=light?boost:flash,title=light?'Boost':'Flash',help=light?'Boost live view':'Flash Sync · Flash detection';
 return button(which,ic(light?14:15)+'<span class="toolname">'+title+'</span><small>'+(on?'ON':'OFF')+'</small>','tool'+(on?' on':''),help,false,'aria-pressed="'+on+'"')
}
function renderStrip(){
 const focused=document.activeElement,wasTile=qpane.contains(focused),wasRail=strip.contains(focused),oldKey=focused?.dataset?.k;
 const open=qActive(),back=page!=='home',live=page==='home';
 toggle.hidden=asleep;
 display.setAttribute('aria-label','WLV-01 · '+modes[mode]);
 toggle.title=back?'Go back':'Menu · Swipe up to switch modes';
 toggle.dataset.k=back?'back':'menu';
 toggle.setAttribute('aria-expanded',String(back));
 toggleLabel.textContent=back?'BACK':'MENU';
 strip.className='strip '+(live?'live':open?'quick':'sub')+(mode===1?' macro':' standard');
 const html=[],rows=[];
 function add(span,markup){rows.push(span);html.push(markup)}
 if(open){
   rows.push(166,76,166);html.push(qrail())
 }else if(live){
   if(armed)key=1;
   if(key===2&&autoOff())key=1;
   add(mode===0?336:264,slider(key));
   if(armed)add(72,button('disarm',ic(15)+'<span>Disarm</span>','tool on','Disarm flash detection'));
   else add(72,cyl());
   if(mode===1)add(72,macroTool('boost'))
   }else if(page==='xy'){
   add(8,title('Point'));
   for(const i of [0,1])add(15,button('axis'+i,'<span>'+(i?'Y':'X')+' <span class="axisval">'+Math.round(s.pt[i]/(i?480:640)*100)+'%</span></span><small>'+(i?'↑ Up · Down ↓':'↑ Right · Left ↓')+'</small>','axis','Swipe up or down to move the point '+(i?'vertically':'horizontally'),false,'data-slide="axis'+i+'"'));
   add(8,button('center','Center','compact solo'))
 }
 if(!open||!strip.querySelector('[data-k="qok"]'))strip.innerHTML=html.join('');
 strip.style.gridTemplateRows=rows.map(n=>'minmax(0,'+n+'fr)').join(' ');
 strip.dataset.grid=rows.join(' ');strip.dataset.panel=live?'Slider':page;
 paintQ();preparePanel();
 display.classList.toggle('asleep',asleep);
 display.classList.toggle('inMenu',open);
 q('.well').inert=qActive()||asleep;
 strip.inert=asleep;
 if((wasTile||wasRail)&&!focused.isConnected&&!asleep){
  const option=wasTile&&open?q('.tile.chosen'):q('[data-k="'+oldKey+'"]');
  (option||toggle).focus({preventScroll:true})
 }
 pad.disabled=glass.disabled=armed;
 view.classList.toggle('armed',armed);
}
box.innerHTML=other.innerHTML='<canvas class="reticle" aria-hidden="true"></canvas>';
box.insertAdjacentHTML('beforeend','<canvas class="splitImage" width="124" height="124"></canvas>');
let rawSource=null,graySource=null;
const sourceCanvas=document.createElement('canvas');
sourceCanvas.width=640;sourceCanvas.height=480;
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
let bins=new Uint32Array(128),cache='',clean,peaks;
function drawBase(){
 const img=photos[s.scene];if(!img.naturalWidth)return;
 const factor=actual()[2],brightness=Math.pow(factor,.48),lamp=mode===1&&boost?Math.min(3.1,Math.max(1,1/brightness)):1;
 const id=[format,s.scene,brightness,lamp,s.focus,s.film,!!ghost,s.peak,s.low,s.high,s.grid,armed,held,design.color,held?s.pt.join('.'):''].join('-');
 if(cache!==id){
 cache=id;const src=ctx(sourceCanvas),to=ctx(dest),marked=ctx(q('.marks'));
 if(rawSource!==img){rawSource=img;src.drawImage(img,0,0,640,480);graySource=src.getImageData(0,0,640,480).data}
 const gray=graySource,frame=crop();
 if(!clean){clean=to.createImageData(640,480);peaks=marked.createImageData(640,480)}else peaks.data.fill(0);
 const p=clean.data,pk=peaks.data,acc=design.color.slice(1).match(/../g).map(a=>parseInt(a,16));
 bins.fill(0);
 let threshold=[10000,168,104,57][s.peak];
 const scale=held?2:1,ox=held?clip(Math.round(s.pt[0])-160,0,320):0,oy=held?clip(Math.round(s.pt[1])-120,0,240):0;
 if(!held&&!s.high&&!s.low&&!s.peak&&format===9){
  const tone=new Uint8ClampedArray(256),freq=new Uint32Array(256);
  for(let k=0;k<256;k++)tone[k]=clip(Math.round(k*brightness),0,255)*lamp;
  for(let off=0;off<gray.length;off+=4){const k=gray[off];freq[k]++;p[off]=p[off+1]=p[off+2]=tone[k];p[off+3]=255}
  for(let k=0;k<256;k++)bins[clip(Math.round(k*brightness),0,255)>>1]+=freq[k]
 }else for(let y=0;y<480;y++)for(let x=0;x<640;x++){
  const i=4*(y*640+x),j=4*((oy+Math.floor(y/scale))*640+ox+Math.floor(x/scale));
  const b=gray[j],unlit=clip(Math.round(b*brightness),0,255);if(x>=frame.x&&x<640-frame.x&&y>=frame.y&&y<480-frame.y)bins[unlit>>1]++;
  p[i]=p[i+1]=p[i+2]=unlit*lamp;p[i+3]=255;
  if(s.high&&unlit>248&&(x+y)%8<3){pk[i]=acc[0];pk[i+1]=acc[1];pk[i+2]=acc[2];pk[i+3]=215}
  else if(s.low&&unlit<10&&(x-y+5000)%9<2){pk[i]=pk[i+1]=pk[i+2]=245;pk[i+3]=202}
  else if(!armed&&s.peak&&x>2&&x<637&&y>2&&y<477){
    const detail=Math.abs(b*4-gray[j-4]-gray[j+4]-gray[j-2560]-gray[j+2560]);
    if(detail>threshold&&unlit>10&&unlit<249){pk[i]=acc[0];pk[i+1]=acc[1];pk[i+2]=acc[2];pk[i+3]=203}
  }
 }
 paintFilm(p,s.film);
 if(ghost&&double){for(let j=0;j<p.length;j+=4){for(let c=0;c<3;c++)p[j+c]=p[j+c]*.62+ghost[j+c]*.38}}
 to.putImageData(clean,0,0);marked.putImageData(peaks,0,0);
 if(s.grid&&!held&&!armed){
   marked.lineWidth=1;
   for(let j=1;j<=2;j++){
    const x=Math.round(frame.x+j*frame.w/3),y=Math.round(frame.y+j*frame.h/3);
    marked.fillStyle='#1117';marked.fillRect(x+1,0,1,480);marked.fillRect(0,y+1,640,1);
    marked.fillStyle='#fffb';marked.fillRect(x,0,1,480);marked.fillRect(0,y,640,1)
   }
 }
 }
 hud();
 all('.reading canvas').forEach(c=>{
   if(c.hidden)return;
   const a=ctx(c),w=c.width,h=c.height;
   a.clearRect(0,0,w,h);
   const last=bins.length-1,max=Math.max(...bins.subarray(1,last),1);
   const edge=i=>16+Math.round(i*(w-32)/bins.length);
   const center=i=>(edge(i)+edge(i+1))/2;
   const warn=[],red='#ff5239';
   a.fillStyle='#f0f0eb';
   for(let j=0;j<=last;j++){
     const height=clip(Math.round(Math.pow(bins[j]/max,.65)*(h-9)),1,h-8);
     a.fillRect(edge(j),h-7-height,edge(j+1)-edge(j),height)
   }
   a.fillStyle='#a1a39e';
   for(let j=0;j<=4;j++)a.fillRect(Math.round(center(0)+(center(last)-center(0))*j/4)-1,h-5,2,5);
   for(const [bin,side] of [[0,'shadows'],[last,'highlights']]){
     if(bins[bin]<154)continue;
     const x=center(bin);
     a.clearRect(x-3,0,6,h);
     a.fillStyle=red;
     a.fillRect(x-3,29,6,h-36);
     a.fillRect(x-3,h-5,6,5);
     a.beginPath();a.moveTo(x,1);a.lineTo(x-14,24);a.lineTo(x+14,24);a.closePath();
     a.strokeStyle='#101111bd';a.lineWidth=3;a.stroke();a.fill();
     warn.push(side)
   }
   c.setAttribute('aria-label','Live histogram'+(warn.length?' · clipping in '+warn.join(' and '):''));
 });
}
function pos(el,x,y,w){
 const left=clip(Math.round(x/factX()-w/2),2,wide()-w-2),top=clip(Math.round(y-w/2),2,high()-w-2);
 el.style.width=w/wide()*100+'%';el.style.left=left/wide()*100+'%';el.style.top=top/high()*100+'%';
 return {left,top,w}
}
// Sample only the target area, including masks, markings and the movable loupe.
const sample=ctx(document.createElement('canvas'));
function drawReticle(el,{left,top,w},gx,gy){
 const ink=ctx(el.querySelector('.reticle'));
 if(ink.canvas.width!==w){ink.canvas.width=ink.canvas.height=w}
 if(sample.canvas.width!==w){sample.canvas.width=sample.canvas.height=w}
 sample.fillStyle='#050505';sample.fillRect(0,0,w,w);
 const frame=crop(),x=frame.x/factX()-left,y=frame.y-top;
 sample.save();sample.beginPath();sample.rect(x,y,frame.w/factX(),frame.h);sample.clip();
 if(!pad.classList.contains('edges'))sample.drawImage(dest,-left,-top,wide(),high());
 sample.drawImage(q('.marks'),-left,-top,wide(),high());sample.restore();
 if(!glass.hidden)sample.drawImage(q('.glass canvas'),gx-left,gy-top,design.size,design.size);
 const bg=sample.getImageData(0,0,w,w).data,out=ink.createImageData(w,w),p=out.data;
 if(el===box&&s.focus===4&&!s.face){
   // Continuous negative with a soft shoulder to retain detail in the shadows and snow.
   const k=1.55,scale=.5/Math.tanh(k),amount=sight.contrast/100;
   const line=sight.stroke,arm=Math.round(w/3),diagonal=line*Math.SQRT2;
   for(let y=0;y<w;y++)for(let x=0;x<w;x++){
     // Leave four equal corner arms. The lower right retains the diagonal cut.
     if((x>=arm&&x<w-arm)||(y>=arm&&y<w-arm))continue;
     const edge=2*w-1-x-y-sight.bevel;
     if(edge<0)continue;
     const straight=x<line||y<line||x>=w-line||y>=w-line;
     const coverage=straight?1:Math.min(1,diagonal-edge+0.5);
     if(coverage<=0)continue;
     const i=4*(y*w+x);
     const l=(.2126*bg[i]+.7152*bg[i+1]+.0722*bg[i+2])/255;
     const t=.5+scale*Math.tanh(k*(1-2*l));
     p[i]=234+amount*(86+169*(1-(1-t)**3)-234);
     p[i+1]=59+amount*(211*t*t-53);
     p[i+2]=52+amount*(193*t*t-48);
     p[i+3]=edge===0?128:255*coverage;
   }
   ink.putImageData(out,0,0);return
 }
 const len=clip(Math.round(w*.22),9,18);
 // Average along each stroke to keep fine foliage from breaking the 2 px line into dots.
 for(const xSide of [0,w-1])for(const ySide of [0,w-1]){
   const offset=(u,v)=>4*((ySide?ySide-v:v)*w+(xSide?xSide-u:u));
   for(const horizontal of [true,false]){
     const at=(d,t)=>horizontal?offset(clip(d,0,len-1),t):offset(t,clip(d,0,len-1));
     for(let d=horizontal?0:2;d<len;d++){
       let sum=0;
       for(let j=d-2;j<=d+2;j++)for(let t=0;t<2;t++){
         const i=at(j,t);sum+=.2126*bg[i]+.7152*bg[i+1]+.0722*bg[i+2]
       }
       // Force a contrast step at middle grey, where a plain inverse vanishes.
       const luma=sum/10,light=luma<118,a=light?luma/118:(luma-118)/137;
       for(let t=0;t<2;t++){
         const i=at(d,t);
         p[i]=light?255:50+136*a;p[i+1]=light?98+138*a:28*a;p[i+2]=light?72+150*a:12*a;
         p[i+3]=255
       }
     }
   }
 }
 ink.putImageData(out,0,0)
}
function showAids(){
 if(qActive()||asleep)return;
 const showFace=s.face&&s.scene===2,faceMiss=s.face&&!showFace;
 const visible=!held&&!armed&&!faceMiss&&!!s.lens;
 const size=design.size,img=photos[s.scene];
 const range=s.focus===2;
 box.hidden=armed||held||faceMiss||(!visible&&[0,1,7].includes(s.focus))||s.focus===6&&!s.tracking;
 other.hidden=!showFace||armed||held;
 box.classList.toggle('face',showFace);box.classList.toggle('range',range);box.classList.toggle('track',s.focus===6);
 let mainFrame,otherFrame;
 if(showFace){
    const t=portraits[s.subject],u=portraits[1-s.subject];
    mainFrame=pos(box,t[2],t[3],141);otherFrame=pos(other,u[2],u[3],141)
 }else mainFrame=pos(box,...s.pt,range?125:s.focus===3?116:visible&&s.focus===4?sight.size:visible?54:42);
 if(range&&!box.hidden){
   const b=ctx(box.querySelector('.splitImage'));b.clearRect(0,0,124,124);
   b.drawImage(dest,258,178,124,124,0,0,124,124);b.globalAlpha=.48;
   b.drawImage(dest,265,178,124,124,0,0,124,124);b.globalAlpha=1
 }
 glass.hidden=!visible;
 const gx=Math.round(8+s.anchor[0]*(wide()-16-size));
 const gy=Math.round(8+s.anchor[1]*(high()-16-size));
 if(visible){
   glass.style.width=size/wide()*100+'%';glass.style.left=gx/wide()*100+'%';glass.style.top=gy/high()*100+'%';
   const a=ctx(q('.glass canvas'));
   if(img.naturalWidth){
    const px=clip(s.pt[0]*img.naturalWidth/640-size/2,0,img.naturalWidth-size);
    const py=clip(s.pt[1]*img.naturalHeight/480-size/2,0,img.naturalHeight-size);
    const lum=Math.pow(actual()[2],.48);
    a.filter='brightness('+(lum*(mode===1&&boost?Math.min(3.1,Math.max(1,1/lum)):1))+')';
    a.imageSmoothingQuality='high';
    a.drawImage(img,Math.round(px),Math.round(py),size,size,0,0,364,364);a.filter='none';
    if(s.film){const raw=a.getImageData(0,0,364,364);paintFilm(raw.data,s.film);a.putImageData(raw,0,0)}
   }
 }
 if(!box.hidden&&!range)drawReticle(box,mainFrame,gx,gy);
 if(!other.hidden)drawReticle(other,otherFrame,gx,gy);
 const msg=[];
 if(held)msg.push('2×');
 else if(armed)msg.push('FLASH ARMED');
 else if(flash)msg.push('FLASH STANDBY');

 if(!held&&faceMiss&&!armed)msg.push('NO FACE');
 if(!held&&!armed&&!flash){
   if(double)msg.push(sequence?'DOUBLE · 2 / 2':'DOUBLE · 1 / 2');
   else if(multi)msg.push(multiNames[multi].toUpperCase()+(multi>=2&&multi<=4?' · '+sequence+' / '+[0,0,5,6,9][multi]:sequence?' · ACTIVE':''));
 }
 tag.textContent=msg.join('  /  ');
 shadeOverlays()
}
function shadeOverlays(){
 const W=wide(),H=high();
 function bright(x,y,w,h){
  if(!clean)return false;
  let high=0,count=0;
  for(let a=1;a<16;a+=1)for(let b=1;b<5;b++){
    const u=clip(Math.floor((x+w*a/16)*640/W),0,639),v=clip(Math.floor((y+h*b/5)*480/H),0,479);
    if(clean.data[4*(640*v+u)]>168)high++;
    count++
  }
  return high>count*.64
 }
 power.classList.toggle('lightScene',bright(12,12,36,34));
 read.classList.toggle('lightScene',bright(12,H-44,218,32));
 tag.classList.toggle('lightScene',bright(W-82,12,70,20));
 letter.classList.toggle('lightScene',bright(W/2-85,44,170,25))
}
function reveal(){if(!qActive())showAids()}
function update(full=true){
 display.dataset.edge=design.edge;display.dataset.mirror=mir;
 const frame=crop(),mask=q('.mask');mask.style.setProperty('--x',frame.x/6.4+'%');mask.style.setProperty('--y',frame.y/4.8+'%');
 pad.classList.toggle('edges',s.focus===7&&!held&&!armed);
 display.style.setProperty('--shade',design.shade/100);
 display.style.setProperty('--type-val',design.textSize/8+'cqw');
 display.style.setProperty('--type-label',(design.textSize-2)/8+'cqw');
 display.style.setProperty('--photo',(800-design.width)/8+'%');display.style.setProperty('--ratio',wide()+' / '+high());
 display.style.setProperty('--visible','100%');root.style.setProperty('--signal',design.color);
 battery();if(full)renderStrip();drawBase();showAids()
}
function save(){if(!armed)s.selected=key}
function refresh(){update();save()}
function choose(i){
 if(busy()){toast('Finish the sequence');return}
 if(armed){toast('Disarm the flash before switching modes');return}
 if(i!==0&&i!==1)return;
 feedbackUntil=0;
 if(mode!==i){
   s.selected=key;
   double=false;sequence=0;ghost=null;multi=0;
   mode=i;s=profiles[mode];key=s.selected;
   flash=false;held=false
 }
 toast('');toLive();refresh();toast(modes[mode],740)
}
function target(x,y){
 if(s.face){
   if(s.scene!==2){toast('No face detected');return}
   s.subject=Math.hypot(x-portraits[0][2],y-portraits[0][3])<=Math.hypot(x-portraits[1][2],y-portraits[1][3])?0:1;
   s.pt=subjectPt(s.subject)
 }else if(s.focus===4||s.focus===6){s.pt=limitPoint(x,y);if(s.focus===6)s.tracking=true}
 reveal();showAids()
}
function flashReady(){
 clearTimeout(armTimer);
 armTimer=setTimeout(()=>{if(armed){armed=false;toLive();refresh();toast('Flash disarmed · 60 s')}},60000)
}
function fire(){
 shots++;
 const flick=q('.blink');flick.hidden=false;
 setTimeout(()=>flick.hidden=true,230);
 toast(armed?'Flash detected · '+shots:'Shot '+shots+' · simulated',850)
}
function trigger(){
 if(asleep){asleep=false;toLive();refresh();return}
 if(qActive()||page!=='home'){toLive();refresh();return}
 if(double){
   if(!ghost){if(!clean){toast('Loading preview');return}ghost=clean.data.slice();sequence=1;update();toast('First shot · Reframe');return}
   double=false;sequence=0;ghost=null;update();fire();toast('Double exposure simulated');return
 }
 if(multi){
    if(multi>=2&&multi<=4){
     sequence++;fire();if(sequence===[0,0,5,6,9][multi]){sequence=0;multi=0;toast('Sequence complete')}
    }else if(!sequence){sequence=1;toast(multi===1?'Exposure started':'Simulated video started')}
    else{sequence=0;fire();toast(multi===1?'Exposure ended':'Simulated video ended')}
    update();return
 }
 page='home';
 if(mode===1&&flash){
   armed=!armed;clearTimeout(armTimer);if(armed)flashReady();else reveal();
   toast('');refresh();return
 }
 update();fire()
}
function change(i,v){
 const k=nudge(i);if(i===2&&autoOff()||armed&&i!==1)return;
 exposeData();
 s[k]=clip(v,armed&&i===1?1:0,steps[i].length-1)
}
function action(k){
 if(!k)return;
 toast('');
 if(qActive()){
   if(k==='qprev'){selectQ(idx-1,true);return}
   if(k==='qnext'){selectQ(idx+1,true);return}
   if(k==='qok'){runQ(idx);return}
   if(k==='back')qBack();
   refresh();return
 }
 if(k==='menu')openQ();
 else if(k==='cycle'&&!armed){key=nextChannel();exposeData();primeTick();clickTick(true);feedback.classList.remove('revealed')}
 else if(k==='back')qBack();
 else if(k==='boost')boost=!boost;
 else if(k==='disarm'){trigger();return}
 else if(k==='center')target(320,240);

 refresh()
}

function point(e){let r=view.getBoundingClientRect();return rawPoint((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
function moving(e){
 if(!gesture||gesture.id!==e.pointerId)return;
 const g=gesture,dy=(g.y-e.clientY)*(mir===1?-1:1)*480/display.getBoundingClientRect().height,dist=Math.hypot(g.x-e.clientX,g.y-e.clientY);
 if(dist>4)g.moved=true;
 if(g.act==='dial'){dragTape(g,e);return}
 if(g.type==='key'&&page==='home'&&g.act==='menu'&&!armed&&!busy()){
   if(Math.abs(g.y-e.clientY)>Math.abs(g.x-e.clientX)||g.pulling)modePull(g,e.clientY);return
 }
 if(g.type==='image'){
   if(!g.focusDrag&&g.moved&&dy>0&&Math.abs(g.y-e.clientY)>Math.abs(g.x-e.clientX)*1.25)return;
   if(g.moved)target(...point(e));return
 }
 if(!g.moved)return;
 if(g.type==='film'){
   g.grid.classList.add('dragLut');
   g.grid.scrollTop=g.top+(g.y-e.clientY)*(mir===1?-1:1);
   return
 }
 if(g.type==='glass'){
  const [x,y]=point(e);s.anchor=[clip(((x-g.dx)/factX()-8)/(wide()-16-design.size),0,1),clip(((y-g.dy)/factY()-8)/(high()-16-design.size),0,1)];reveal();showAids();return
 }
 if(g.type==='slide'){
  if(g.act.startsWith('q')){
    if(Math.abs(dy)<9&&!g.scrub)return;
    g.scrub=true;g.moved=true;
    const jump=Math.round(-dy/31);
    strip.dataset.motion=dy>0?'up':'down';
    strip.style.setProperty('--shift-thumb',clip(-dy*.16,-2.8,2.8)+'cqw');
    if(jump!==g.last){g.last=jump;selectQ(clip(g.start+jump,0,currentQ()-1),true)}return
  }
  if(g.act.startsWith('axis')){
    let i=+g.act[4],p=g.base.slice();p[i]+=(i?-1:1)*dy*(i?2.8:3.55);
    target(...p);
    const v=q('[data-k="'+g.act+'"] .axisval');if(v)v.textContent=Math.round(s.pt[i]/(i?480:640)*100)+'%';
    return
  }

 }
}
function begin(e){
 if(gesture||e.button!==0||!e.isPrimary||held||asleep)return;
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 let g={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
 if(b===pad||b===glass){
   if(armed||qActive()||asleep)return;
   if(page!=='home'&&b===pad){qBack();refresh();return}
   if(b===pad){
    g.type='image';g.pt=s.pt.slice();g.subject=s.subject;
    const [x,y]=point(e);
    g.focusDrag=!s.face&&Math.hypot(x-s.pt[0],y-s.pt[1])<26
   }
   else{
    const r=glass.getBoundingClientRect(),v=view.getBoundingClientRect();g.type='glass';g.dx=(mir===2?r.right-e.clientX:e.clientX-r.left)/v.width*640;g.dy=(mir===1?r.bottom-e.clientY:e.clientY-r.top)/v.height*480;
    reveal()
   }
 }else if(b.dataset.qi!==undefined){
   g.idx=Number(b.dataset.qi);
   if(section===4){
     // Leave touch panning, inertia and cancellation to the scroll container.
     if(e.pointerType==='touch')return;
     g.type='film';g.grid=b.closest('.filmgrid');g.top=g.grid.scrollTop
   }else g.type='tile'
 }else if(b===toggle||(strip.contains(b)&&!b.dataset.slide)){
   g.type='key';g.act=b.dataset.k
 }else if(b.dataset.slide){
   const rect=b.getBoundingClientRect();
   Object.assign(g,{type:'slide',act:b.dataset.slide,top:rect.top,height:rect.height,base:s.pt.slice()})
 }else return;
 if(g.act?.startsWith('q')){g.start=idx;g.last=0;strip.dataset.motion=g.act==='qok'?'tap':g.act==='qprev'?'up':'down'}
 if(g.act==='menu'&&page==='home'){
  feedback.classList.remove('revealed');
  g.distance=Math.max(26,display.getBoundingClientRect().height*.17);
  g.sign=mir===1?-1:1;primeTick()
 }
 gesture=g;display.setPointerCapture(e.pointerId);e.preventDefault();
 display.focus({preventScroll:true});
 if(g.act==='dial')startTape(g,e)
}
function end(e,cancel=false){
 if(!gesture||gesture.id!==e.pointerId)return;
 const g=gesture;
 if(!cancel&&(g.pulling||g.moved||Math.hypot(g.x-e.clientX,g.y-e.clientY)>4))moving(e);
 gesture=null;
 if(g.act==='dial'){stopTape(g,cancel);return}
 if(g.pulling){hidePull();if(!cancel&&g.ready)choose(1-mode);return}
 if(g.type==='film'){
   if(!g.grid.isConnected)return;
   if(g.moved){
     const pitch=(g.grid.clientHeight+parseFloat(getComputedStyle(g.grid).rowGap))/2;
     g.grid.scrollTop=Math.round(g.grid.scrollTop/pitch)*pitch;
     g.grid.classList.remove('dragLut');syncFilm(g.grid)
   }else if(!cancel)runQ(g.idx);
   return
 }
 if(g.act?.startsWith('q')){
   delete strip.dataset.motion;strip.style.removeProperty('--shift-thumb');
   if(cancel)return;
   if(g.scrub){save();return}
   if(Math.hypot(g.x-e.clientX,g.y-e.clientY)<Math.max(10,display.getBoundingClientRect().height/36))action(g.act);
   return
 }
 if(g.type==='image'||g.type==='key'||g.type==='tile'){
   const dx=Math.abs(g.x-e.clientX),dy=(g.y-e.clientY)*(mir===1?-1:1);
   const threshold=Math.max(22,display.getBoundingClientRect().height*.12);
   const swipe=g.type==='image'&&page==='home'&&dy>=threshold&&dy>dx*1.35&&!g.focusDrag;
   if(g.type==='image'&&(swipe||cancel)){s.pt=g.pt;s.subject=g.subject}
   if(cancel){refresh();return}
   if(swipe){choose(1-mode);return}
   if(g.type==='key'||g.type==='tile'){
     if(Math.hypot(dx,dy)<Math.max(12,threshold*.42)){
       if(g.type==='tile')runQ(g.idx);else action(g.act)
     }
     return
   }
 }
 if(g.type==='image'&&!cancel){
  if(s.focus===6&&!g.moved&&s.tracking&&g.focusDrag)s.tracking=false;else target(...point(e))
   if(!g.moved&&!s.face&&!box.hidden&&s.focus===4)motion(box,[{transform:'scale(1.28)',opacity:.55},{transform:'scale(.94)',opacity:1,offset:.7},{transform:'scale(1)'}],181)
 }
 if(g.type==='glass'&&!cancel)reveal();
 if(g.type==='slide'&&!cancel&&!g.moved){
   if(!g.act.startsWith('axis')){action(g.act);return}
   else toast('Slide vertically to adjust')
 }
 if(g.type==='image')reveal();
 refresh()
}
const display=q('.display');
let capturedId=null;
display.addEventListener('pointerdown',e=>{capturedId=null;begin(e);if(gesture?.id===e.pointerId)capturedId=e.pointerId});
display.addEventListener('click',e=>{
 if(e.detail&&capturedId!==null&&(e.pointerId===capturedId||e.pointerId===undefined||e.pointerId<0)){
   e.stopImmediatePropagation();e.preventDefault();capturedId=null
   return
 }
 if(asleep){trigger();display.focus({preventScroll:true});e.stopImmediatePropagation();return}
},true);
display.addEventListener('pointermove',moving);
strip.addEventListener('wheel',wheelTape,{passive:false});
display.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',()=>{if(gesture)end({pointerId:gesture.id},true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&gesture)end({pointerId:gesture.id},true)});
display.addEventListener('pointerup',e=>end(e));
display.addEventListener('pointercancel',e=>end(e,true));
display.addEventListener('lostpointercapture',e=>end(e,true));
toggle.onclick=()=>action(toggle.dataset.k);
strip.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&(!b.dataset.slide||!e.detail))action(b.dataset.k)});
strip.addEventListener('keydown',e=>{
 const b=e.target.closest('[data-slide]');if(gesture||qActive()||!b||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();const n=['ArrowUp','ArrowRight'].includes(e.key)?1:-1,k=b.dataset.slide;
 if(k.startsWith('axis')){let i=+k[4],xy=s.pt.slice();xy[i]+=(i?-1:1)*n*6;target(...xy)}
 else if(k==='dial'){
   primeTick();
   singleStep(e.key==='Home'?-1:e.key==='End'?1:n,e.key==='Home'?minimum():e.key==='End'?steps[key].length-1:null);
   return
 }
 refresh();q('[data-k="'+k+'"]')?.focus({preventScroll:true})
});
pad.onkeydown=e=>{
 let arrows={ArrowUp:[0,-6],ArrowDown:[0,6],ArrowLeft:[-6,0],ArrowRight:[6,0]};
 if(arrows[e.key]){e.preventDefault();const d=arrows[e.key];if(s.face&&s.scene===2)target(...subjectPt(1-s.subject));else target(s.pt[0]+d[0],s.pt[1]+d[1]);save()}
};
pad.onclick=e=>{if(!e.detail){reveal();showAids()}};
glass.onkeydown=e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(delta){e.preventDefault();s.anchor=s.anchor.map((v,i)=>clip(v+.025*delta[i],0,1));refresh()}};
let heldTimer,down=false;
function press(){
 if(gesture?.act==='dial'){
   const g=gesture;gesture=null;g.moved=true;stopTape(g,false);
   if(display.hasPointerCapture(g.id))display.releasePointerCapture(g.id)
 }
 if(down||gesture)return;
 down=true;
 if(!flash&&!asleep&&page==='home')heldTimer=setTimeout(()=>{if(down){held=true;update()}},1000)
}
function release(cancel=false){
 if(!down)return;
 down=false;clearTimeout(heldTimer);
 if(held){held=false;update()}else if(!cancel)trigger()
}
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&page==='home'){e.preventDefault();if(!e.repeat)press();return}
 if(e.code==='KeyF'&&page==='home'&&armed&&!e.repeat){e.preventDefault();fire();flashReady();return}
 if(qActive()&&e.target.tagName!=='SELECT'){
    if(['ArrowDown','ArrowRight','ArrowLeft','ArrowUp'].includes(e.key)){
     e.preventDefault();
     const tile=e.target.closest('[data-qi]'),vertical=['ArrowDown','ArrowUp'].includes(e.key);
     const active=tile?+tile.dataset.qi:idx;
     const jump=vertical&&(tile||section===4)?Number(q('.qmatrix').style.getPropertyValue('--cols')):1;
     const target=tile&&vertical&&section===9?(e.key==='ArrowDown'?(active<3?3:active===3?4:preference.speed):(active<3?4:active===4?3:preference.speed))
        :active+(['ArrowDown','ArrowRight'].includes(e.key)?jump:-jump);
     selectQ(target,true);
     if(tile)q('.tile.chosen').focus({preventScroll:true});
     return
    }
    if(e.key==='Enter'&&!e.target.closest('button')){e.preventDefault();runQ(idx);return}
 }
 if(e.key==='Escape'){
   if(page!=='home')action('back');
   else window.frameElement?.dispatchEvent(new Event('portfolio:close-project'));
   return
 }

});
document.addEventListener('keyup',e=>{if(e.code==='Space'&&down){e.preventDefault();release()}});
window.addEventListener('blur',()=>release(true));
update();
document.fonts.ready.then(()=>{if(!gesture&&page==='home')tape(stepIndex(key))});
new ResizeObserver(()=>{if(!gesture&&page==='home')tape(stepIndex(key))}).observe(root);

photos.forEach((im,i)=>im.decode().then(()=>{if(s.scene===i)update()}).catch(()=>toast('Scene unavailable')));
})();

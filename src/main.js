import {LAMPS,SHAPES,MADE,TABLES,GUIDE,ROOM,find} from './data.js'
import * as snd from './sound.js'
const root=document.documentElement,$=q=>document.querySelector(q),room=$('.room'),name=$('#name'),facts=$('#facts'),lamp=$('#lamp'),cord=$('#cord'),pic=$('#pic'),shop=$('#shop'),wall=$('.wall'),plate=$('.plate')
const PIC=import.meta.glob('./pics/*.webp',{eager:true,query:'?url',import:'default'}),img=k=>PIC[`./pics/${k}.webp`]||''
const ICON=['<path d="M20 0v9M4 27a16 17 0 0 1 32 0z"/>','<path d="M20 0v7"/><circle cx="20" cy="19" r="12.500"/>','<path d="M20 0v8M16 8h8l12 19H4z"/>','<path d="M20 0v7M9 7h22v22H9z"/>']
let live=null,shape=0,made=0,tab=0,on=false,gap=0
const now=()=>find(shape,made),wireFor=g=>(ROOM.ceiling-ROOM.table-g-now().h)/100,gapFor=w=>Math.round(ROOM.ceiling-ROOM.table-now().h-w*100)
const set=(id,arr)=>{$(id).innerHTML=arr.map((h,i)=>`<button type="button" data-i="${i}" aria-pressed="false">${h}<i></i></button>`).join('');return[...$(id).children]}
const B={shape:set('#shape',SHAPES.map((s,i)=>`<svg viewBox="0 0 40 32" aria-hidden="true">${ICON[i]}</svg><b>${s}</b>`)),made:set('#made',MADE.map(s=>`<b>${s}</b>`)),table:set('#table',TABLES.map(t=>`<b>${t.seats} seats</b><small>${t.long} cm</small><small>${t.n} light${t.n>1?'s':''}</small>`))}
$('#all').innerHTML=LAMPS.map(l=>`<li><a href="${l.href}" target="_blank" rel="noopener"><img src="${img(l.id)}" alt="" width="450" height="450" loading="lazy"><b>${l.name}</b><span>${l.w} × ${l.w} × ${l.h} cm</span><span>${l.of}</span></a></li>`).join('')
$('#guide').href=GUIDE.href

function say(){const l=now()
  for(const[k,v]of[['shape',shape],['made',made],['table',tab]])B[k].forEach((b,i)=>b.setAttribute('aria-pressed',i==v))
  root.classList.toggle('lit',on);cord.setAttribute('aria-pressed',on);cord.firstElementChild.textContent=on?'Off':'Pull'
  if(name.textContent!=(on?l.name:'Pull the cord'))name.textContent=on?l.name:'Pull the cord'
  facts.innerHTML=on?[['Size',`${l.w} × ${l.w} × ${l.h} cm`],['Material',l.of],['Colour',l.colour],['Bulb',l.bulb],['Wire','1 metre'],...(live?[]:[['Hang it','75 to 90 cm above the table']])].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''):''
  shop.href=l.href;shop.innerHTML=`<span>See this light</span><small>whisperinghomes.com</small>`;shop.setAttribute('aria-label',`See ${l.name} on whisperinghomes.com`)
  if(!root.classList.contains('live')){pic.hidden=false;pic.src=img(l.id);pic.alt=`Drawing of a ${MADE[made].toLowerCase()} ${SHAPES[shape].toLowerCase()} pendant over a dining table`}
  if(on)try{history.replaceState(null,'','#'+l.id)}catch(e){}
  requestAnimationFrame(draw)}
function power(v){if(on==v)return;on=v;live?.light(v);say()}
function drop(w,quick){const m=live.wire(w,quick);gap=gapFor(m);lamp.setAttribute('aria-valuemin',gapFor(1));lamp.setAttribute('aria-valuemax',gapFor(.2));lamp.setAttribute('aria-valuenow',gap);lamp.setAttribute('aria-valuetext',`${gap} cm above the table`)}
/* keep the height above the table when the lamp changes */
function pick(k,i){snd.wake();snd.rocker();const g=gap;if(k=='shape')shape=i;else if(k=='made')made=i;else tab=i;if(live){if(k=='table')live.table(i);else live.lamp(LAMPS.indexOf(now()));drop(wireFor(g))}on?say():power(true)}
for(const k in B)B[k].forEach((b,i)=>b.addEventListener('click',()=>pick(k,i)))

/* the cord: tap it, or drag it down until it clicks */
let cy=null,clicked=false
cord.addEventListener('pointerdown',e=>{if(!live||e.button)return;snd.wake();cy=e.clientY;clicked=false;cord.setPointerCapture(e.pointerId);live.pull(.02)})
cord.addEventListener('pointermove',e=>{if(cy===null)return;const d=(e.clientY-cy)/live.where().ppm;live.pull(Math.max(.02,d));if(d>.085&&!clicked){clicked=true;snd.cord(!on);power(!on)}})
const letGo=()=>{if(cy===null)return;cy=null;live.pull(0)}
cord.addEventListener('pointerup',letGo);cord.addEventListener('pointercancel',letGo)
cord.addEventListener('click',()=>{if(clicked){clicked=false;return}snd.wake();live?.pull(.12);setTimeout(()=>{snd.cord(!on);power(!on);live?.pull(0)},live?90:0)})

/* the lamp: drag up and down for height, sideways to swing it */
let g=null
lamp.addEventListener('pointerdown',e=>{if(!live||e.button)return;snd.wake();g={y:e.clientY,x:e.clientX,w:live.wireTo};lamp.setPointerCapture(e.pointerId);root.classList.add('held','used')})
lamp.addEventListener('pointermove',e=>{if(!g)return;drop(g.w+(e.clientY-g.y)/live.where().ppm);live.sway((e.clientX-g.x)*.012);g.x=e.clientX})
const end=()=>{if(!g)return;g=null;root.classList.remove('held');if(gap>=GUIDE.from&&gap<=GUIDE.to)snd.settle()}
lamp.addEventListener('pointerup',end);lamp.addEventListener('pointercancel',end)
lamp.addEventListener('keydown',e=>{const d={ArrowUp:-.05,ArrowRight:-.05,ArrowDown:.05,ArrowLeft:.05,PageUp:-.2,PageDown:.2,Home:9,End:-9}[e.key];if(!d||!live)return;e.preventDefault();snd.wake();root.classList.add('used');drop(live.wireTo+d)})
$('#snd').addEventListener('click',e=>{snd.wake();const b=e.currentTarget,v=b.getAttribute('aria-pressed')!='true';b.setAttribute('aria-pressed',v);b.textContent=v?'Sound on':'Sound off';snd.mute(!v)})
document.addEventListener('visibilitychange',()=>snd.rest(document.hidden))

/* measuring lines, drawn over the picture every time it moves */
const px=(e,x,y)=>e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`,ln=$('#ln'),zone=$('#zone'),mw=$('#mw'),mh=$('#mh'),mg=$('#mg')
function draw(){if(!live?.where)return;const p=live.where(),l=now(),f=v=>v.toFixed(1),x0=p.l[0],x1=p.r[0],y0=p.flt[1],yf=p.fl[1],y1=Math.max(p.l[1],p.r[1]),ty=p.table[1],gx=x1+18,hx=p.fl[0]-14,wy=y1+12
  ln.setAttribute('d',`M${f(x0)} ${f(wy)}H${f(x1)}M${f(x0)} ${f(wy-5)}v10M${f(x1)} ${f(wy-5)}v10M${f(hx)} ${f(y0)}V${f(yf)}M${f(hx-5)} ${f(y0)}h10M${f(hx-5)} ${f(yf)}h10M${f(gx)} ${f(y1)}V${f(ty)}M${f(gx-5)} ${f(y1)}h10M${f(gx-5)} ${f(ty)}h10`)
  zone.setAttribute('d',`M${f(gx)} ${f(p.b[1])}V${f(p.a[1])}`)
  mw.textContent=l.w+' cm';mh.textContent=l.h+' cm';const good=gap>=GUIDE.from&&gap<=GUIDE.to,t=`<b>${gap} cm</b><small>${good?'inside the 75 to 90 guide':gap>GUIDE.to?'guide: 75 to 90, drag down':'guide: 75 to 90, drag up'}</small>`;if(mg.innerHTML!=t)mg.innerHTML=t;root.classList.toggle('good',good)
  px(mw,(x0+x1)/2,wy+4);px(mh,hx-8,(y0+yf)/2);px(mg,gx+8,(y1+ty)/2)
  const pad=26,top=Math.min(p.lt[1],y0)-40;Object.assign(lamp.style,{left:p.fl[0]-pad+'px',width:p.last[0]-p.fl[0]+pad*2+'px',top:top+'px',height:y1-top+34+'px'});Object.assign(cord.style,{left:p.bead[0]-30+'px',top:p.bead[1]-46+'px'})}

/* tell the camera which part of the page is free for the room */
function inset(){if(!live?.where)return;const w=room.clientWidth,h=room.clientHeight,phone=getComputedStyle(room).getPropertyValue('--tall').trim()=='1'
  if(phone){const t=wall.offsetHeight;live.inset([6,t,w-12,plate.offsetTop-t-6],true)}else{const l=wall.offsetLeft+wall.offsetWidth*.86,r=plate.offsetLeft;live.inset([l,0,r-l,h],false)}draw()}

const linked=()=>LAMPS.find(l=>l.id==decodeURIComponent(location.hash.slice(1)))
const load=l=>{shape=l.shape;made=l.made}
addEventListener('hashchange',()=>{const l=linked();if(l&&l!=now()){load(l);live?.lamp(LAMPS.indexOf(l));if(live)drop(wireFor(gap));on?say():power(true)}})
const dead=()=>{live=null;root.classList.remove('live','go');on=true;say()}
if(import.meta.env.DEV)window.__scene=()=>import('./scene.js')
const first=linked();if(first)load(first)
if(root.classList.contains('live')){say();(async()=>{try{const m=await import('./scene.js');live=await m.start($('#gl'),{dead,notch:snd.notch});live.lamp(LAMPS.indexOf(now()),true);drop(first||on?wireFor(82):.42,true);live.onmove=draw;inset();if(first||on){on=true;live.light(true)}else live.nudge();say()
  new ResizeObserver(inset).observe(room);document.fonts.ready.then(inset);root.classList.add('go')
  if(import.meta.env.DEV||/[?&]dev/.test(location.search))window.__n={live,get id(){return now().id},get on(){return on},get gap(){return gap},hang:g=>drop(wireFor(g))}
}catch(e){console.info('Showing the plain version:',e.message);dead()}})()}else dead()

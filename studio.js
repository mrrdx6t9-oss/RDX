const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const sections=all('section'),links=all('nav a'),rig=$('#rig'),pictures=all('#rig>*'),canvas=$('canvas'),ctx=canvas.getContext('2d');
const captions=['Textured grip · Left shoulder','Smoked shell · Front view','Action buttons · Right shoulder','Trigger assembly · Top edge'];
let w,h,x=-400,y=-400,angle=0,scene=-1,frame,last=0,clock=0,motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=n=>Math.min(1,Math.max(0,n)),ease=n=>n*n*(3-2*n);
// Keep the last input as a target. Integrate in real time, independent of
// event rate, so a 125 Hz mouse and a 1000 Hz mouse follow the same path.
let tx=0,ty=0,tracking=false,weight=0,yaw=0,pitch=0,painted=-Infinity;
function followPointer(dt){
 const follow=1-Math.exp(-dt/42), settle=1-Math.exp(-dt/94);
 x+=(tx-x)*follow;
 y+=(ty-y)*follow;
 weight+=((tracking?1:0)-weight)*follow;
 yaw+=((tracking?2*clamp(x/w)-1:0)-yaw)*settle;
 pitch+=((tracking?2*clamp(y/h)-1:0)-pitch)*settle;
}
function releasePointer(){tracking=false}
function go(i){override=null;sections[(i+4)%4].scrollIntoView({behavior:motion?'smooth':'instant'})}
links.forEach((a,i)=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);go(i)});
$('#scroll').onclick=()=>go(scene+1);
$('#inspect').onclick=()=>go(2);
// Every packet contains successive, individually decodable WebP photographs.
// Parse as bytes arrive so a slow connection does not block the entire reel.
// Daylight finish. Keep highlights bright, map red resin to berry pink,
// and cut away the black studio backdrop using both silhouette axes.
const candy=document.createElement('canvas'), atlas=new Image();
candy.width=candy.height=627;candy.id='candy';
const ink=candy.getContext('2d',{willReadFrequently:true});
const lut=new Uint8ClampedArray(65536*3);
for(let v=0;v<256;v++)for(let r=0;r<256;r++){
 const i=(v*256+r)*3, t=Math.min(1,Math.max(0,(r-v-3)/48)), light=Math.sqrt(v/255);
 const shell=Math.min(1,v/45), shine=Math.max(0,(v-45)/210);
 lut[i]=(1-t)*(49+133*shell+73*shine)+t*(210+45*r/255);
 lut[i+1]=(1-t)*(35+128*shell+92*shine)+t*(45+64*r/255+145*light);
 lut[i+2]=(1-t)*(71+145*shell+39*shine)+t*(104+44*r/255+110*light);
}
let candyKey='';
function finish(source,key,sx=0,sy=0,side=627){
 if(!day||key===candyKey)return;
 const n=627;
 ink.clearRect(0,0,n,n);ink.drawImage(source,sx,sy,side,side,0,0,n,n);
 const pixels=ink.getImageData(0,0,n,n),d=pixels.data;
 const top=new Int16Array(n).fill(n),bottom=new Int16Array(n).fill(-1);
 const left=new Int16Array(n).fill(n),right=new Int16Array(n).fill(-1);
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
  if(d[i]+d[i+1]+d[i+2]<35)continue;
  if(y<top[x])top[x]=y;bottom[x]=y;
  if(x<left[y])left[y]=x;right[y]=x;
 }
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
  const edge=Math.min(y-top[x],bottom[x]-y,x-left[y],right[y]-x);
  if(edge<0){d[i+3]=0;continue}
  const j=(((d[i+1]+d[i+2])>>1)*256+d[i])*3;
  d[i]=lut[j];d[i+1]=lut[j+1];d[i+2]=lut[j+2];
  if(edge<2)d[i+3]=125+65*edge;
 }
 ink.putImageData(pixels,0,0);candyKey=key;
 if(!candy.isConnected)rig.append(candy);
}
function daylight(){
 if(!day)return;
 const reel=document.getElementById('reel');
 if(reel&&rig.classList.contains('has-reel'))finish(reel,'r'+reel.dataset.frame);
 else if(atlas.naturalWidth){
  const side=atlas.naturalWidth/2;
  finish(atlas,'a'+angle,(angle%2)*side,(angle>>1)*side,side);
 }
}
atlas.onload=daylight;
function makeReel(){
 const surface=document.createElement('canvas');
 surface.width=surface.height=627;
 surface.id='reel';
 const brush=surface.getContext('2d',{alpha:false});
 rig.append(surface);
 let priority=new Set();
 const files=[],cache=new Map(),busy=new Set(),loading=new Set(),bad=new Set();
 let wanted=0,shown=-1,direction=1,enabled=false;
 const capacity=matchMedia('(max-width: 740px)').matches?10:18;
 async function packet(g){
  if(g<0||g>2||loading.has(g))return;
  loading.add(g);
  try{
   const response=await fetch('turn'+g+'.bin');
   if(!response.ok)throw Error('Frame packet '+response.status);
   const reader=response.body.getReader();
   let index=g*101,tail=new Uint8Array(0);
   const end=g===2?304:index+101;
   while(true){
    const {done,value}=await reader.read();
    if(done)break;
    const bytes=new Uint8Array(tail.length+value.length);
    bytes.set(tail);bytes.set(value,tail.length);
    const view=new DataView(bytes.buffer);
    let at=0;
    while(at+4<=bytes.length){
     const size=view.getUint32(at,true);
     if(!size||size>500000||index>=end)throw Error('Invalid frame packet');
     if(at+4+size>bytes.length)break;
     files[index++]=new Blob([bytes.subarray(at+4,at+4+size)],{type:'image/webp'});
     at+=size+4;
    }
    tail=bytes.slice(at);
    pump()
   }
   if(index!==end||tail.length)throw Error('Incomplete frame packet');
  }catch(error){
   console.warn('Controller photographs remain available',error.message);
   setTimeout(()=>loading.delete(g),15000)
  }
 }
 function paint(){
  if(!enabled)return;
  // Never show a stale decode from a previous scroll direction.
  let best=wanted;
  if(!cache.has(best)){
   let distance=shown<0?5:Math.min(5,Math.abs(shown-wanted));
   for(const k of cache.keys())if(Math.abs(k-wanted)<distance){
    best=k;distance=Math.abs(k-wanted)
   }
  }
  if(!cache.has(best)||shown===best)return;
  brush.drawImage(cache.get(best),0,0);
  shown=best;
  surface.dataset.frame=String(best);
  surface.style.opacity=1;
  rig.classList.add('has-reel');daylight()
 }
 function pump(){
  if(!enabled)return;
  const order=[wanted];
  for(let n=1;n<=Math.floor(capacity*.6);n++){
   order.push(wanted+n*direction);
   if(n<=capacity*.3)order.push(wanted-n*direction)
  }
  priority=new Set(order);
  for(const k of order){
   if(busy.size>=3)break;
   if(!files[k]||busy.has(k)||cache.has(k)||bad.has(k))continue;
   busy.add(k);
   createImageBitmap(files[k]).then(bitmap=>{
    cache.set(k,bitmap);
    while(cache.size>capacity){
     let far=null;
     for(const id of cache.keys())if(!priority.has(id)&&(far===null||Math.abs(id-wanted)>Math.abs(far-wanted)))far=id;
     cache.get(far).close();cache.delete(far)
    }
    paint()
   }).catch(()=>bad.add(k)).finally(()=>{busy.delete(k);pump()})
  }
 }
 return (k,on)=>{
  enabled=on;
  if(!on||bad.has(k)||(!files[k]&&Math.abs(k-shown)>6)){
   surface.style.opacity=0;rig.classList.remove('has-reel');shown=-1
  }
  if(!on)return;
  if(k!==wanted)direction=Math.sign(k-wanted);
  wanted=k;
  const group=Math.min(2,Math.floor(k/101));
  packet(group);
  if(k>group*101+30)packet(group+1);
  if(k<group*101+60)packet(group-1);
  paint();pump()
 }
}
const scrub=typeof createImageBitmap==='function'?makeReel():()=>{};
let cursor=null,override=null,lastScroll=0,previousFrame=-1,lastMask;
function showTurn(p,dt){
 if(Math.abs(scrollY-lastScroll)>2){override=null;lastScroll=scrollY}
 const aim=override===null?p*101:override;
 if(!motion||cursor===null)cursor=aim;
 else {
  const delta=aim-cursor;
  const step=Math.min(Math.abs(delta)*(1-Math.exp(-dt/74)),dt*.24);
  cursor=Math.abs(delta)<.15?aim:cursor+Math.sign(delta)*step
 }
 const k=Math.round(cursor);
 if(k!==previousFrame){
  previousFrame=k;
  const nearest=Math.round(k/101);
  angle=nearest;
  $('#count').textContent='0'+(nearest+1)+' / 04';
  $('#caption').textContent=captions[nearest];
  const view=[2,1,3,4][nearest];
  pictures.forEach((el,j)=>el.style.opacity=Number(j===view))
 }
 scrub(k,motion);daylight()
}

function rotate(n){
 const current=override===null?angle:override/101;
 override=((current+n+4)%4)*101;
 lastScroll=scrollY;
 render()
}
$('#prev').onclick=()=>rotate(-1);
$('#next').onclick=()=>rotate(1);
let startX;
addEventListener('touchstart',e=>startX=e.touches[0].clientX,{passive:true});
addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-startX;if(scene===2&&Math.abs(dx)>70)rotate(-Math.sign(dx))});
function backdrop(p){
 ctx.clearRect(0,0,w,h);
 function point(a,b){
  const dx=a-x,dy=b-y,k=weight*.16*Math.exp(-(dx*dx+dy*dy)/11000);
  ctx.lineTo(a+dx*k,b+dy*k)
 }
 ctx.lineWidth=.85;ctx.setLineDash([5,8]);ctx.strokeStyle=day?'#191a2355':'#ffffff42';
 let unit=Math.min(w/21,h/16),ox=w*.08,oy=h*.21;
 for(let i=0;i<=7;i++){
  ctx.beginPath();
  for(let j=0;j<=70;j++)point(ox+i*unit,oy+j*unit/10);
  ctx.stroke();ctx.beginPath();
  for(let j=0;j<=70;j++)point(ox+j*unit/10,oy+i*unit);
  ctx.stroke()
 }
 ctx.setLineDash([]);
 const gradient=ctx.createLinearGradient(0,0,w,0);
 gradient.addColorStop(0,'#fa141010');gradient.addColorStop(.43,'#fa141000');gradient.addColorStop(.72,'#fa1410df');gradient.addColorStop(1,'#fa141072');
 ctx.strokeStyle=gradient;ctx.lineWidth=1;
 for(let j=0;j<24;j++){
  ctx.beginPath();
  for(let a=0;a<w+9;a+=8){
   const u=a/w;
   point(a,h*(.47+.007*j+.052*Math.sin(16*u+j*.11+clock*.38)+.045*Math.sin(9*u+p*2)-.025*Math.cos(u*30-clock*.23+j*.05)))
  }
  ctx.stroke()
 }
 // Fixed particle seeds. Each axis drifts by at most two pixels.
 for(let j=1;j<=105;j++){
  const a=(j*.618034%1)*w+2*Math.sin(clock*.3+j),b=(j*.37331%1)*h+2*Math.cos(clock*.31+j);
  let dx=a-x,dy=b-y,k=weight*.09*Math.exp(-(dx*dx+dy*dy)/6800);
  ctx.fillStyle=j%3?(day?'#10101877':'#ffffff50'):'#ff371b9a';ctx.fillRect(a+dx*k,b+dy*k,1.3,1.3)
 }
}
function render(now=performance.now()){
 cancelAnimationFrame(frame);
 const elapsed=Math.max(0,now-last);
 const dt=Math.min(50,elapsed);
 if(motion){clock+=dt*.001;followPointer(dt)}
 else weight=yaw=pitch=0;
 last=now;
 let p=clamp(scrollY/(sections[3].offsetTop||1))*3,i=Math.round(p),portrait=w<=h;
 if(i!==scene){
  scene=i;
  links.forEach((a,j)=>{if(i===j)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  $('#current').textContent='0'+(i+1);
  $('footer').style.setProperty('--pos',(i+1)*25+'%');
  $('#scroll').textContent=i===3?'↑  Back to top':'↓  Scroll to explore'
 }
 let f=motion?ease(clamp(p)):i?1:0;
 sections[0].style.opacity=1-clamp(p*1.7);
 sections[0].setAttribute('aria-hidden',p>.59?'true':'false');
 let xx=portrait?24+26*f:21+53*f,yy=portrait?60+12*f:53-3*f;
 let scale=portrait?.64+.36*f:.72+.28*f;
 let roll=motion?-12*(1-f)+Math.sin(p*Math.PI)*6:0;
 // Continuous subpixel poses, no quantization or per-event animation queue.
 const travel=Math.min(13,w*.011), tilt=i===2?14:9;
 rig.style.transform=`translate3d(${xx*w/100+yaw*travel}px,${yy*h/100+Math.sin(clock)*2+pitch*travel*.65}px,0) perspective(1250px) rotateY(${yaw*tilt}deg) rotateX(${-pitch*tilt*.72}deg) rotateZ(${roll+yaw*2}deg) scale(${scale})`;
 // Keep background lines behind the controller and chapter text away from the fixed navigation.
 const mask='radial-gradient(ellipse '+Math.round((portrait?Math.min(w*.78,h*.41):Math.min(w*.42,h*.78))*scale*.51)+'px '+Math.round((portrait?Math.min(w*.78,h*.41):Math.min(w*.42,h*.78))*scale*.38)+'px at '+xx+'% '+yy+'%, #0001 0%, #0002 67%, black 112%)';
 if(lastMask!==mask)canvas.style.maskImage=lastMask=mask;
 for(let j=1;j<=3;j++){
  const distance=Math.abs(p-j);
  sections[j].style.opacity=1-ease(clamp((distance-.25)/.24));
  sections[j].style.visibility=distance>=.49?'hidden':'visible'
 }
 showTurn(p,elapsed);
 rig.style.filter='brightness('+(1+(motion?.25*Math.sin(Math.PI*p)**8:0))+')';
 // Let the controller animate on every display refresh. Limit only idle canvas work.
 const active=tracking&&(Math.abs(tx-x)+Math.abs(ty-y)>.15||weight<.995)||(!tracking&&weight>.001);
 if(!motion||active||now-painted>=32||frame===undefined){
  backdrop(p);painted=now
 }
 if(motion&&!document.hidden)frame=requestAnimationFrame(tick)
}
function tick(now){render(now)}
function size(){
 w=innerWidth;h=innerHeight;
 let d=Math.min(devicePixelRatio,1.7);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);painted=-Infinity;render()
}
function preference(){
 $('#motion').textContent=motion?'Ⅱ  Motion on':'▶  Motion off';
 $('#motion').setAttribute('aria-pressed',String(motion));
 document.body.classList.toggle('moving',motion);render()
}
$('#motion').onclick=()=>{motion=!motion;releasePointer();preference()};
onresize=size;onscroll=()=>{if(!motion)render()};
onpointermove=e=>{
 if(!motion||e.pointerType==='touch')return;
 tx=e.clientX;ty=e.clientY;
 if(!tracking){x=tx;y=ty}
 tracking=true
};
document.onpointerleave=releasePointer;
addEventListener('blur',releasePointer);
addEventListener('pointercancel',releasePointer);
document.onvisibilitychange=()=>render();
const modal=$('dialog'),tap=$('#tap'),message=$('#message');
let timer,ready,phase;
function popup(game){
 clearTimeout(timer);phase=0;
 $('#tag').textContent=game?'RDX lab / reflex':'RDX Game Studio';
 $('h3').textContent=game?'Red light':'Credits';
 message.textContent=game?'Wait for the button to turn red. Tap it as fast as you can.':'Game and creative direction by Ritam Bag. Controller imagery generated with OpenAI. Palette selected with Spiky.';
 tap.hidden=!game;tap.textContent='Start';tap.classList.remove('hot');modal.showModal()
}
$('#credits').onclick=()=>popup(false);$('#secret').onclick=()=>popup(true);
modal.onclose=()=>clearTimeout(timer);
tap.onclick=()=>{
 if(!phase){
  phase=1;tap.textContent='Wait…';message.textContent='Watch the button.';
  timer=setTimeout(()=>{phase=2;ready=performance.now();tap.classList.add('hot');tap.textContent='Tap!'},1100+Math.random()*2800)
 }else{
  clearTimeout(timer);message.textContent=phase===1?'Too soon. Try again.':Math.round(performance.now()-ready)+' ms';
  phase=0;tap.textContent='Retry';tap.classList.remove('hot')
 }
};
onkeydown=e=>{
 if(modal.open)return;
 if(scene===2&&['ArrowLeft','ArrowRight'].includes(e.key))rotate(e.key==='ArrowLeft'?-1:1);
 if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey)popup(true)
};
function poll(){
 let pad=Array.from(navigator.getGamepads()).find(Boolean);
 if(pad){
  let key=[0,1,12,13,14,15].find(k=>pad.buttons[k]?.pressed);
  if(key!==poll.old){
   if(key===1)modal.close();
   else if(key===0){if(modal.open)tap.hidden?modal.close():tap.click();else if(scene===1)($('#play')||$('#download'))?.click();else go(scene+1)}
   else if(!modal.open&&key>=12){let n=key%2?1:-1;if(scene===2&&key>=14)rotate(n);else if(scene===1&&key>=14)shiftGame(n);else go(scene+n)}
   poll.old=key
  }
  requestAnimationFrame(poll)
 }
}
addEventListener('gamepadconnected',poll);
const themeButton=$('#theme'),root=document.documentElement;
let day=!!root?.classList.contains('day');
function setTheme(value){
 day=value;if(day&&!atlas.src)atlas.src="angles.webp";
 root?.classList.toggle('day',day);
 themeButton.setAttribute('aria-pressed',String(day));
 themeButton.title=day?'Switch to night mode':'Switch to day mode';
 painted=-Infinity;
}
themeButton.onclick=()=>{
 setTheme(!day);
 try{localStorage.setItem('rdx.theme',day?'day':'night')}catch{}
 render()
};
setTheme(day);
size();preference();

const shelf=$('#games .copy'),launch=$('#launch a'),fallback=shelf.cloneNode(true);
const gameURL=v=>v.startsWith('asset:')?'/api/desk?action=asset&file='+encodeURIComponent(v.slice(6)):v;
let games=[],currentGame=0;
const picker=document.createElement('div');
picker.className='picker';
picker.innerHTML='<button aria-label="Previous game">←</button><output aria-live="polite"></output><button aria-label="Next game">→</button>';
const [before,after]=picker.querySelectorAll('button');
function displayGame(index,dir=0){
 if(!games.length){shelf.textContent='New games coming soon.';launch.textContent='Coming soon';return}
 currentGame=(index+games.length)%games.length;
 const g=games[currentGame],card=fallback.cloneNode(true);
 card.className='gameCard';
 const find=s=>card.querySelector(s);
 find('#version').textContent=[g.category,g.version,g.devices].filter(Boolean).join(' · ')||'RDX Arcade';
 find('h2').textContent=g.gameTitle;
 find('h2').classList.toggle('long',g.gameTitle.length>18);
 find('#summary').textContent=g.summary;
 find('details p').textContent=g.controls||'';
 find('#notes').textContent=[g.notes,g.tags].filter(Boolean).join(' · ');
 find('details').hidden=!(g.controls||g.notes||g.tags);
 if(g.cover||g.thumb){const img=new Image();img.alt='';img.src=gameURL(g.cover||g.thumb);img.onerror=()=>img.remove();card.prepend(img)}
 for(const k of ['play','download']){
  const link=find('#'+k);
  if(!g[k]){link.remove();continue}
  link.href=gameURL(g[k]);
  if(g[k]!=='/download/pico')link.removeAttribute('download');
  if(/^https:/i.test(g[k])){link.target='_blank';link.rel='noopener noreferrer'}
  link.onclick=e=>{
   if(g[k]==='#reaction'){e.preventDefault();popup(true)}
   window.va?.('event',{name:'game_'+k,data:{game:g.id}})
  }
 }
 picker.querySelector('output').textContent=(currentGame+1)+' / '+games.length;
 picker.hidden=games.length<2;
 shelf.replaceChildren(picker,card);
 if(motion&&dir)card.animate([{transform:'translateX('+dir*55+'px)',opacity:.15},{transform:'translateX(0)',opacity:1}],{duration:300,easing:'ease-out'});
}
function shiftGame(n){if(games.length>1)displayGame(currentGame+n,n)}
before.onclick=()=>{shiftGame(-1);before.focus({preventScroll:true})};
after.onclick=()=>{shiftGame(1);after.focus({preventScroll:true})};
let start;
shelf.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
shelf.addEventListener('touchend',e=>{
 if(!start)return;
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)shiftGame(-Math.sign(dx));start=null
},{passive:true});
addEventListener('keydown',e=>{if(scene===1&&!modal.open&&!e.altKey&&!e.metaKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();shiftGame(e.key==='ArrowRight'?1:-1)}});
if(location.hash==='#reaction')popup(true);
fetch('/api/desk?action=public').then(r=>r.ok?r.json():Promise.reject()).then(data=>{
 if(!Array.isArray(data.games))return;
 games=data.games;
 if(games.length)launch.textContent=games[0].gameTitle+' ↘';
 launch.onclick=()=>displayGame(0);
 displayGame(0)
}).catch(()=>console.warn('Using bundled game listing'));

const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const sections=all('section'),links=all('nav a'),rig=$('#rig'),pictures=all('#rig>*'),canvas=$('canvas'),ctx=canvas.getContext('2d');
const captions=['Smoked shell · Front view','Textured grip · Left shoulder','Action buttons · Right shoulder','Trigger assembly · Top edge'];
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
function go(i){sections[(i+4)%4].scrollIntoView({behavior:motion?'smooth':'instant'})}
links.forEach((a,i)=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);go(i)});
$('#scroll').onclick=()=>go(scene+1);
$('#inspect').onclick=()=>go(2);
function rotate(n){
 angle=(angle+n+4)%4;
 $('#count').textContent='0'+(angle+1)+' / 04';
 $('#caption').textContent=captions[angle];
 render();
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
 ctx.lineWidth=.85;ctx.setLineDash([5,8]);ctx.strokeStyle='#ffffff42';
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
  ctx.fillStyle=j%3?'#ffffff50':'#ff371b9a';ctx.fillRect(a+dx*k,b+dy*k,1.3,1.3)
 }
}
function render(now=performance.now()){
 cancelAnimationFrame(frame);
 const dt=Math.max(0,Math.min(50,now-last));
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
 // Photographic cuts, timed to the scroll and carried through by the light sweep.
 let view=i===0?0:i===1?3:i===2?1+angle:4;
 pictures.forEach((el,j)=>el.style.opacity=Number(j===view));
 rig.style.filter='brightness('+(1+(motion?.25*Math.sin(Math.PI*p)**8:0))+')';
 // Let the controller animate on every display refresh. Limit only idle canvas work.
 const active=tracking||weight>.001;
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
   else if(key===0){if(modal.open)tap.hidden?modal.close():tap.click();else if(scene===1)$('#play').click();else go(scene+1)}
   else if(!modal.open&&key>=12){let n=key%2?1:-1;if(scene===2&&key>=14)rotate(n);else go(scene+n)}
   poll.old=key
  }
  requestAnimationFrame(poll)
 }
}
addEventListener('gamepadconnected',poll);
size();preference();
fetch('catalogue.json').then(r=>r.json()).then(data=>{
 for(let key of ['gameTitle','version','summary','notes'])if(typeof data[key]==='string')$('#'+key).textContent=data[key];
 $('#launch a').textContent=$('#gameTitle').textContent+' ↘'
}).catch(()=>{});
for(let key of ['play','download'])$('#'+key).addEventListener('click',()=>window.va?.('event',{name:'pico_'+key}));

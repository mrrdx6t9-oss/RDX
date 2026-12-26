'use strict';
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),panel=$('section'),start=$('#start');
const arenas=['frostpeak','crimson-roof','neon-depths'], foes=['scruff','shade','fang','brutus','vex'],friends=['milo','pip'],powers=['plasma-gun','nova-grenade','frost-core','overdrive'],fruit=['apple','watermelon'];
const images={},pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let W=1280,state='loading',best=0,audio,sound=true,prev=0,clock=0,remaining,score,hp,chain,peak,lastHit,phase,order,targets,effects,power,energy,spawn,nextBonus,serial,kick,hurt,drag,trail=[],pauseAt=0;
try{best=Number(localStorage.picoSkillsBest)||0}catch{}
function resize(){
 W=Math.round(720*canvas.clientWidth/canvas.clientHeight);
 const scale=Math.min(2,Math.max(1,devicePixelRatio*canvas.clientHeight/720));
 canvas.width=W*scale;canvas.height=720*scale;ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingQuality='high';
}
resize();addEventListener('resize',resize);
function tone(f,d=.09,end=f){
 if(!audio||!sound)return;
 const a=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 a.frequency.value=f;a.frequency.exponentialRampToValueAtTime(end,t+d);
 g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.0001,t+d);
 a.connect(g).connect(audio.destination);a.start();a.stop(t+d)
}
function wake(){if(window.AudioContext&&sound){audio??=new AudioContext();audio.resume()}}
$('#audio').onclick=e=>{sound=!sound;wake();tone(600);e.target.textContent=sound?'SOUND ON':'SOUND OFF';e.target.blur()};
function menu(title,desc,button){
 panel.hidden=false;$('h1').innerHTML=title;$('section p').innerHTML=desc;start.textContent=button;
}
function begin(){
 wake();tone(440,.19,900);panel.hidden=true;start.blur();drag=null;trail=[];
 if(state!=='paused'){
 remaining=45;score=chain=peak=phase=energy=serial=kick=hurt=0;hp=100;lastHit=-5;spawn=.08;nextBonus=4;targets=[];effects=[];power='';
 order=arenas.slice();for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 }
 state='play';prev=performance.now()
}
start.onclick=begin;
function pause(){if(advance(performance.now())){state='paused';drag=null;menu('PAUSED',score+' points • '+Math.ceil(remaining)+'s left','RESUME ▶')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function finish(){
 if(window.parent && window.parent!==window) window.parent.postMessage({type:'pico:score',score},location.protocol==='file:'?'*':location.origin)
 drag=null;trail=[];
 state='end';best=Math.max(score,best);try{localStorage.picoSkillsBest=best}catch{}
 tone(590,.35,180);menu('<b>'+score.toLocaleString('en-US')+'</b> PTS',(hp?'Time up':'Out of health')+' • Best combo ×'+peak+'<br>Personal best　'+best,'REPLAY ↻')
}
const lane=i=>W*(.19+i*.31),size=()=>Math.min(154,W*.27);
function addTarget(){
 const free=[0,1,2].filter(i=>!targets.some(t=>t.l===i));
 if(!free.length)return;
 const l=pick(free),bonus=nextBonus<40&&remaining<=45-nextBonus;
 let name=bonus?powers[(nextBonus-4)/10]:serial%9===5?pick(fruit):serial%5===3?pick(friends):pick(foes);
 if(bonus)nextBonus+=10;
 serial++;
 const enemy=foes.includes(name);
 targets.push({l,name,enemy,host:friends.includes(name),hits:enemy?2:1,age:0,duration:2.65-phase*.32,height:395+Math.random()*149,y:790,blink:0});
 spawn=.85-phase*.14
}
function fx(x,y,name,text='',color='#fff'){effects.push({x,y,name,text,color,age:0})}
function hit(t,splash=false){
 if(t.dead)return;
 const x=lane(t.l),y=t.y;
 kick=.17;
 fx(x,y,power==='overdrive'?'slash-gold':'slash-cyan');
 if(t.enemy&&!splash&&!powers.slice(0,2).includes(power)&&--t.hits){
 t.blink=.16;t.age=Math.min(t.age,t.duration-.45);tone(270,.07,560);return
 }
 t.dead=true;
 if(t.host){score=Math.max(0,score-100);chain=0;hurt=.22;tone(220,.2,80);fx(x,y,'','−100','#ff8097')}
 else if(t.enemy){
 chain++;peak=Math.max(peak,chain);lastHit=clock;
 const points=(60+5*Math.min(8,chain-1))*(power==='overdrive'?2:1);
 score+=points;fx(x,y,'impact','+'+points,'#ffef66');tone(480+chain*18,.12,990);
 if(!splash&&power==='nova-grenade')for(const u of targets)if(u.enemy&&!u.dead&&Math.hypot(lane(u.l)-x,u.y-y)<W*.39+65)hit(u,true)
 }else if(fruit.includes(t.name)){
 const heal=Math.min(100-hp,t.name==='apple'?22:32);hp+=heal;score+=30;fx(x,y,'flash',heal?'+'+heal+' HP':' +30','#76ffb8');tone(600,.2,1200)
 }else{power=t.name;energy=6;fx(x,y,'flash',['ONE SHOT','BLAST','FREEZE','2× SCORE'][powers.indexOf(power)],'#73ffff');tone(400,.25,1450)}
}
function tick(dt){
 remaining=Math.max(0,remaining-dt);
 const stage=Math.min(2,Math.floor((45-remaining)/15));
 if(stage!==phase){phase=stage;tone(700,.16,1100)}
 const slow=power==='frost-core'?Math.min(dt,energy):0;
 energy=Math.max(0,energy-dt);if(energy<1e-9){energy=0;power=''}
 if(clock-lastHit>=2.8)chain=0;
 kick=Math.max(0,kick-dt);hurt=Math.max(0,hurt-dt);
 spawn-=dt;if(spawn<=0)addTarget();
 for(const t of targets){
 if(t.dead)continue;
 t.age+=dt-.44*slow;t.blink=Math.max(0,t.blink-dt);
 const progress=t.age/t.duration;
 t.y=810-4*progress*(1-progress)*(t.height+90);
 if(progress>=1){
 t.dead=true;
 if(t.enemy&&t.name!=='scruff'){hp=Math.max(0,hp-(t.name==='fang'?16:10));chain=0;hurt=.26;tone(145,.18,55)}
 }
 }
 targets=targets.filter(t=>!t.dead);
 effects=effects.filter(e=>(e.age+=dt)<.65);trail=trail.filter(p=>clock-p.t<.13);
 if(!remaining||!hp)finish()
}
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*720/r.height,t:clock}}
function swipe(p){
 const a=drag.p,dx=p.x-a.x,dy=p.y-a.y;
 if(dx*drag.dx+dy*drag.dy<0&&drag.travel>24){drag.seen.clear();drag.travel=0}
 if(Math.hypot(dx,dy)>2){drag.dx=dx;drag.dy=dy}
 drag.travel+=Math.hypot(dx,dy);
 for(const t of targets){
 const x=lane(t.l),f=clamp(((x-a.x)*dx+(t.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
 if(!drag.seen.has(t)&&Math.hypot(x-a.x-f*dx,t.y-a.y-f*dy)<size()*.55){drag.seen.add(t);hit(t)}
 }
 drag.p=p;trail.push(p)
}
canvas.onpointerdown=e=>{
 if(drag||e.button!==0||!advance(performance.now()))return;
 if(e.clientY-canvas.getBoundingClientRect().top<canvas.clientHeight*.13&&Math.abs(point(e).x-W/2)<Math.min(80,W*.11)){pause();return}
 canvas.setPointerCapture(e.pointerId);trail=[];drag={id:e.pointerId,p:point(e),dx:0,dy:0,travel:0,seen:new Set()};swipe(drag.p)
};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId&&advance(performance.now()))swipe(point(e))};
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId||!advance(performance.now()))return;
 const p=point(e);
 if(p.x!==drag.p.x||p.y!==drag.p.y)swipe(p);
 drag=null
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
addEventListener('keydown',e=>{
 if(e.repeat||state==='loading'||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if([' ','enter'].includes(k)){e.preventDefault();if(state!=='play')begin();return}
 if(k==='p'||k==='escape'){state==='paused'?begin():pause();return}
 if(state!=='play')return;
 const i=['j','k','l','1','2','3','arrowleft','arrowdown','arrowright'].indexOf(k);
 if(i>=0&&advance(performance.now())){e.preventDefault();const t=targets.find(t=>t.l===i%3&&t.y<714);if(t)hit(t)}
});
function pic(n,x,y,w,h=w*images[n].height/images[n].width){ctx.drawImage(images[n],x-w/2,y-h/2,w,h)}
function text(s,x,y,z,c='#fff'){
 ctx.font='italic 900 '+z+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle='#100d30';ctx.lineWidth=z*.17;ctx.strokeText(s,x,y);ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function drawHud(){
 const s=Math.min(1,W/880),y=21+34*s;
 pic('health',172*s,y,300*s);
 ctx.save();ctx.beginPath();ctx.rect(22*s,0,(61+220*hp/100)*s,100);ctx.clip();pic(hp>30?'fill':'low',172*s,y,300*s);ctx.restore();
 pic('score',W-157*s,y,270*s);text(score.toLocaleString('en-US'),W-116*s,y,36*s);
 pic('clock',W/2,y,154*s);text(Math.ceil(remaining)+'s',W/2+18*s,y,34*s);
 const q=Math.min(1,W/650);
 if(power){
 const X=97*q,Y=43+68*s+29*q;
 pic('timers/'+power,X,Y,156*q);pic('ring-'+Math.ceil(energy*10/6),X,Y,156*q);text(Math.ceil(energy)+'s',X+36*q,Y,28*q)
 }
 if(chain>1){
 const X=W-104*q,Y=45+68*s+30*q;
 pic('combo',X,Y,164*q);
 const a='x'+chain;[...a].forEach((n,i)=>pic(n,X+(i-(a.length-1)/2)*32*q,Y-16*q,47*q))
 }
 if(45-remaining-phase*15<1.6)text(order[phase].replace('-',' ').toUpperCase(),W/2,y+61*s,23*q,'#a5fcff');
}
function draw(){
 const active=state==='play'||state==='paused',w=Math.min(W*.24,238);
 pic(active?order[phase]:'neon-depths',W/2,360,1280,720);
 if(!active){
 const big=W>850;
 for(const [i,name] of ['brutus','shade','vex','fang'].entries()){
 pic(name,W*(big?[.135,.245,.764,.87][i]:[.11,.34,.66,.89][i]),(big?[420,198,196,421][i]:116)+8*Math.sin(clock*2+i),big?[210,148,149,202][i]:Math.min(99,W*.21))
 }
 }else{
 for(let i=0;i<3;i++){
 const x=lane(i);
 ctx.fillStyle='#0a0a28aa';ctx.beginPath();ctx.roundRect(x-24,642,48,40,12);ctx.fill();
 text('JKL'[i],x,663,24,'#bcf6ff')
 }
 for(const t of targets){
 const x=lane(t.l),y=t.y,d=size()*(t.enemy||t.host?1:.68);
 ctx.save();ctx.translate(x,y);ctx.rotate(.09*Math.sin(t.age*4+t.l));pic(t.name,0,0,d);ctx.restore();
 if(t.enemy){
 for(let i=0;i<t.hits;i++){
 ctx.fillStyle='#241031';ctx.fillRect(x+(i-t.hits/2)*18,y+d*.53,18,10);ctx.fillStyle='#ff685a';ctx.fillRect(x+(i-t.hits/2)*18+2,y+d*.53+2,14,6)
 }
 if(t.blink)pic('flash',x,y,d*.64)
 }else if(t.host)text('SAFE',x,y+d*.58,Math.min(20,d*.2),'#7affbd')
 }
 for(const e of effects){
 if(e.age<.2&&e.name){ctx.globalAlpha=1-e.age*5;pic(e.name,e.x,e.y,size()*(e.name.startsWith('slash')?1.37:.82)*(1+e.age*2));ctx.globalAlpha=1}
 if(e.text){ctx.globalAlpha=Math.min(1,(.65-e.age)*4);text(e.text,e.x,e.y-40-e.age*94,Math.min(36,W*.054),e.color);ctx.globalAlpha=1}
 }
 if(trail.length>1){
 ctx.beginPath();for(const p of trail)ctx.lineTo(p.x,p.y);
 ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#25e9ff99';ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke()
 }
 if(hurt){ctx.fillStyle='rgba(255,30,62,'+hurt*.7+')';ctx.fillRect(0,0,W,720)}
 drawHud()
 }
 const h=active?w*.73:w,bob=5*Math.sin(clock*3),swing=active?Math.sin(kick/.17*Math.PI):0;
 pic('left-gauntlet',h*.48,730-h*.36+bob,h*.82);
 pic(active&&power==='plasma-gun'?'right-blaster':active&&power==='nova-grenade'?'right-grenade':'right-blade',W-h*.47-swing*h*.33,737-h*.42-bob-swing*h*.37,h)
}
// Count all active time, including delayed frames. Ignore stale frame timestamps after input.
function advance(now){
 if(state!=='play')return false;
 while(now>prev&&state==='play'){
  const ms=Math.min(100,now-prev);
  prev+=ms;
  const dt=Math.min(remaining,ms/1000);
  clock+=dt;
  tick(dt)
 }
 return state==='play'
}
function frame(now){
 if(state==='play')advance(now);
 else if(state!=='paused'){clock+=Math.max(0,now-prev)/1000;prev=now}
 draw();requestAnimationFrame(frame)
}
Promise.all(Object.entries(files).map(async ([key,url])=>{
 const im=new Image();im.src=url;await im.decode();images[key]=im
})).then(()=>{
 $('#loader').hidden=true;state='ready';
 menu('PICO’S <b>SKILLS</b>','Slash enemies twice. Spare green hosts.<br><b>45 seconds</b>　•　Fruit heals','PLAY　▶');
 requestAnimationFrame(frame)
}).catch(err=>{console.error(err);$('#loader').hidden=true;menu('LOAD ERROR','Check assets and reload.','RELOAD');start.onclick=()=>location.reload()})

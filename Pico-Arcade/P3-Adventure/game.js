'use strict';
const $=s=>document.querySelector(s),cv=$('canvas'),c=cv.getContext('2d'),panel=$('section'),I={},keys=new Set();
const actorScale=.92, incomingRadius=36;
const weapons=['Pulse Pistol','Rapid Blaster','Scatter Shot','Flamethrower','Frost Cannon','Rocket Launcher','Arc Rifle','Prism Laser','Golden Minigun'];
const items=['apple','watermelon','armour-vest','energy-shield','energy-drink','frost-core','magnet','nova-grenade','score-booster','overdrive','double-grenade'];
const modes=['Blitz','Adventure','Endless Survival'],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let state='load',mode=0,stage=0,lvl=0,P,M=[],shots=[],loot=[],effects=[],boss,T=0,t=0,road=0,score=0,combo=0,lastKill=0,spawn,drop,turn,won,transition,previous=0,drag,audio,sound=true,record=0,notice='',noticeTime=0;
const approach=[7,7,7,10,10,10,12,12,12,15];
let checkpoint=0,earned=0,flankAt,side,hazard,nextStorm;
const stormNames=['Crosswind','Scrap shower','Blizzard','Laser grid','Sandstorm','Airstrike','Cursed fog','Lava surge','Gravity rift','Void collapse'];
const stormColors=['#fdcd69','#ff9963','#92eeff','#ff62e1','#ffb845','#ff675e','#79ffbd','#ff5928','#9e92ff','#ff3273'];
function points(n){
 if(mode!==1){score+=n;return}
 let value=Math.min(450-earned,Math.round(n*35/approach[lvl]));earned+=value;score+=value
}
function tone(f,end,d=.09,v=.04){
 if(!sound||!audio)return;
 let o=audio.createOscillator(),g=audio.createGain(),a=audio.currentTime;
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,a+d);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,a+d);o.connect(g).connect(audio.destination);o.start();o.stop(a+d)
}
function wake(){if(window.AudioContext&&sound){audio??=new AudioContext();audio.resume()}}
$('#sound').onclick=e=>{sound=!sound;wake();tone(500,850);e.target.textContent=sound?'SOUND ON':'SOUND OFF';e.target.blur()}
function screen(title,sub,buttons){
 panel.hidden=false;$('h1').innerHTML=title;$('p').innerHTML=sub;let box=$('div');box.replaceChildren();
 for(let [label,fn] of buttons){let b=document.createElement('button');b.textContent=label;b.onclick=fn;box.append(b)}
 $('#keys').innerHTML='WASD / arrows or drag to move　•　Auto-fire<br>Space grenade　•　Shift dash　•　P or tap Ⅱ to pause'
}
function home(){state='home';lvl=3;screen('PICO’S<br><b>ADVENTURE</b>','Dodge, power up and take down the boss.<br>45-second sprint　/　10 highways　/　Survive forever',modes.map((n,i)=>[n,()=>begin(i)]))}
function resume(){keys.clear();drag=null;wake();state='play';previous=performance.now();panel.hidden=true}
function pause(){if(!advance(performance.now()))return;state='pause';screen('PAUSED',levels[lvl]+'　•　'+score+' pts',[['Resume',resume],['Modes',home]])}
function newPlayer(y){
 return {x:640,y,hp:100,arm:0,bombs:3,dash:0,cd:0,inv:0,gun:0,gunTime:0,fire:0,buffs:{},dx:0,dy:-1}
}
function begin(m){
 mode=m;stage=T=score=combo=road=0;P=newPlayer(602);
 enter();resume();tone(360,960,.2)
}
function say(msg){notice=msg;noticeTime=1.45}
function enter(){
 checkpoint=score;earned=0;flankAt=4;side=1;hazard=null;nextStorm=mode===1?Math.min(8,approach[stage]-3):8;lvl=mode?stage%10:0;t=turn=transition=0;spawn=.3;drop=2;boss=null;M=[];shots=[];loot=[];effects=[];won=false;
 say((mode===2?'WAVE '+(stage+1):modes[mode].toUpperCase())+'  •  '+levels[lvl])
}
function finish(title){
 if(window.parent && window.parent!==window) window.parent.postMessage({type:'pico:score',score,mode},location.protocol==='file:'?'*':location.origin)
 state='end';let key='picoP3_'+mode;record=score;
 try{record=Math.max(Number(localStorage[key])||0,score);localStorage[key]=record}catch{}
 tone(600,160,.35);screen('<b>'+score.toLocaleString('en-US')+'</b> PTS',title+'　•　'+modes[mode]+'<br>'+levels[lvl]+'　/　Best '+record, [['Retry',()=>begin(mode)],...(mode===1&&stage>0&&P.hp<=0?[['Checkpoint',()=>{score=checkpoint;combo=0;P=newPlayer(600);enter();resume()}]]:[]),['Modes',home]])
}
function fx(n,x,y,w,life=.4){effects.push({n,x,y,w,life,a:0})}
function hurt(d){
 if(P.inv>0||P.buffs['energy-shield']||won)return;
 P.inv=lvl===9?.6:.85;combo=0;let block=Math.min(P.arm,d);P.arm-=block;P.hp=Math.max(0,P.hp-d+block);tone(170,50,.17);fx('blast',P.x,P.y,88,.25)
}
function kill(e){
 e.dead=true;combo++;lastKill=T;
 if(mode===1){
 if(e.big)score+=500+(lvl===9?1500:0);
 else points((8+Math.min(4,Math.floor(combo/4)))*(P.buffs['score-booster']?2:1))
 }else score+=Math.round((e.big?750:e.kind===2?50:30)*Math.min(3,1+.5*Math.floor(combo/5))*(P.buffs['score-booster']?2:1))
 fx('blast',e.x,e.y,e.big?420:138);tone(190,45,.19);
 if(e.big){
 won=true;transition=1.35;shots=[];M=[];score+=mode===2?300:0;fx('ko',640,310,450,1.28)
 }else if(combo%5===0)fx('boom',e.x,e.y-40,192,.55)
}
function damage(e,d){if(e.dead||won)return;e.hp-=d;e.flash=.07;if(e.hp<=0)kill(e)}
function grenade(){
 if(!P.bombs||won)return;
 P.press=T+.16;P.bombs--;shots=shots.filter(s=>!s.enemy);
 for(let e of M)damage(e,e.big?125:999);
 fx('blast',640,398,410);fx('boom',640,355,300,.63);tone(260,30,.32)
}
function dash(){
 if(P.cd>0||won)return;
 P.dash=.15;P.cd=3;P.inv=Math.max(P.inv,.46);tone(290,1430,.13)
}
function collect(k){
 points(mode===1?3:15);tone(640,1250,.13);
 if(/^w[0-8]$/.test(k)){P.gun=+k[1];P.gunTime=P.gun===8?5:8;say(weapons[P.gun]);return}
 if(k==='apple'||k==='watermelon')P.hp=Math.min(100,P.hp+(k==='apple'?20:35));
 else if(k==='armour-vest')P.arm=Math.min(100,P.arm+50);
 else if(k.includes('grenade'))P.bombs=Math.min(3,P.bombs+(k==='double-grenade'?2:1));
 else P.buffs[k]=k==='energy-shield'?5:7;
 say(k.replaceAll('-',' ').toUpperCase())
}
function rate(){return mode===0?T/48:Math.min(1.7,stage*.115)}
function enemy(big=false){
 let kind=turn++%3,h=big?(mode===0?1140:Math.round(760+stage*185+(lvl===9?1200:0))):Math.round((32+kind*11)*(1+rate()));
 let e={kind,big,x:big?640:rand(518,762),y:big?266:380,r:big?84:28,hp:h,max:h,age:0,aim:rand(-500,500),fire:big?1.1:.66+kind*.13,flash:0};
 M.push(e);if(big){if(lvl===9){P.hp=Math.min(100,P.hp+30);P.cd=0}boss=e;shots=[];say(bosses[lvl].toUpperCase());tone(120,360,.6)}
}
function flank(){
 side*=-1;
 let life=44+rate()*38;
 M.push({side,kind:1,big:false,x:640+side*700,y:335,r:47,hp:life,max:life,age:0,fire:.84,flash:0})
}
function weather(dt){
 if(t>=flankAt){flank();flankAt=t+(lvl===9?2.9:6.1-2*rate())}
 if(lvl===0)return;
 if(t>=nextStorm){
 const width=lvl===9?236:174;
 hazard={x:clamp(P.x,310,970),width,delay:lvl===9?.92:1.4,duration:lvl===2?4:2.25,tick:0};
 nextStorm=t+(lvl===9?5:9.5)
 }
 let h=hazard;if(!h)return;
 h.delay-=dt;if(h.delay>0)return;
 h.duration-=dt;h.tick-=dt;
 if(Math.abs(P.x-h.x)<h.width/2&&h.tick<=0){
  if(!P.inv&&!P.buffs['energy-shield']){
   if(lvl===2)P.freeze=.4;
   let d=lvl===9?7:4,absorb=Math.min(d,P.arm);P.arm-=absorb;P.hp=Math.max(0,P.hp-d+absorb);combo=0;tone(160,80)
  }
  h.tick=.48
 }
 if(h.duration<=0)hazard=null
}
// FX stay on the simulation clock. No visual randomness, external assets or gameplay changes.
const bossBolts=[
 ['#ff6257','#ffe28d'],['#ff8b46','#fff0ba'],['#4de8ff','#dcfbff'],
 ['#ff52f0','#ffd2ff'],['#ff762c','#ffdfa0'],['#ff534d','#ffdcab'],
 ['#b26aff','#eacaff'],['#ff542e','#fff090'],['#a28bff','#e0d9ff'],['#ff3f9b','#ffd7f2']
];
const sideColors=['#ffcc66','#ffe190','#ffdb87','#ffe18c','#ffcc69','#ffd068','#ffce84','#ffcb70','#ffd599','#ffd27a'];
const wrap=(a,n)=>((a%n)+n)%n;
function line(x,y,X,Y,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function shape(coords,fill,stroke,width=1){
 c.beginPath();c.moveTo(coords[0],coords[1]);for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
 c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function pill(x,y,w,h,r,fill,stroke){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke()}
}
function glow(x,y,r,color,alpha=.3){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(.38,color+'60');g.addColorStop(1,color+'00');
 c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function snowflake(x,y,r,color){
 c.save();c.translate(x,y);c.strokeStyle=color;c.lineWidth=Math.max(.8,r*.13);c.beginPath();
 for(let i=0;i<3;i++){let a=i*Math.PI/3;let xx=Math.cos(a)*r,yy=Math.sin(a)*r;c.moveTo(-xx,-yy);c.lineTo(xx,yy)}
 c.stroke();c.restore()
}
function stormAtmosphere(h){
 if(h.delay>0||lvl!==2)return;
 // Distant gusts have very low opacity, leaving scenery, enemies and HUD readable.
 c.save();
 let mist=c.createLinearGradient(0,170,0,660);mist.addColorStop(0,'#bcefff00');mist.addColorStop(.47,'#bcefff21');mist.addColorStop(1,'#bcefff00');
 c.fillStyle=mist;c.fillRect(0,160,1280,500);
 c.lineCap='round';
 for(let i=0;i<100;i++){
  let depth=(i%5)/4,x=wrap(i*197.31+T*(65+depth*245),1450)-95,y=180+wrap(i*53.6+T*(9+depth*31),480),length=4+depth*24;
  c.globalAlpha=.13+depth*.2;line(x,y,x-length,y-length*.27,'#e6fbff',.9+depth*1.5);
  if(i%11===0){c.globalAlpha=.24;snowflake(x,y,2+depth*3,'#e6fbff')}
 }
 // Feathered translucent snowdrift banks pass across the distant road.
 for(let i=0;i<8;i++){
  let x=wrap(i*204+T*(86+i*4),1460)-90,y=300+i*24;
  c.save();c.translate(x,y);c.rotate(.14);c.scale(2.5,.46);glow(0,0,75+i*3,'#e5f9ff',.12);c.restore()
 }
 c.restore()
}
// Hazard art is layered behind targets. Markers follow the exact horizontal hit test.
function weatherArt(x,y,w,a=1,angle=0,flip=1){
 const key='weather'+lvl,im=I[key];
 c.save();c.translate(x,y);c.rotate(angle);c.scale(flip,1);c.globalAlpha*=a;
 pic(key,0,0,w,w*im.height/im.width);c.restore()
}
function paintHazard(){
 const h=hazard;if(!h||won||!lvl)return;
 const col=stormColors[lvl],warn=h.delay>0,half=h.width/2;
 stormAtmosphere(h);
 c.save();c.translate(h.x,0);
 // Soft pools of reflected light on the road.
 for(let j=0;j<4;j++){
  c.save();c.translate(0,441+j*82);c.scale(1,1.35);
  glow(0,0,half*1.28,col,warn?.17:.46);c.restore()
 }
 const phase=T*3,drift=Math.sin(phase)*8;
 if(!warn){
  switch(lvl){
   case 1:
    for(let i=0;i<5;i++){
     const u=wrap(T*.85+i*.2,1);
     weatherArt(Math.sin(i*31+T)*39,344+u*407,64+u*49,Math.sin(u*Math.PI),T*2+i)
    }break;
   case 2:case 4:{
    const ice=lvl===2;
    weatherArt(drift,545+Math.sin(T*2)*39,half*2,.94,.08*Math.sin(phase));
    for(let j=0;j<7;j++){
     const u=wrap(j/7+T*.49,1);
     c.save();c.translate(Math.sin(phase+j)*13,700-u*292);c.scale(1,.36);
     glow(0,0,half*.93,ice?'#daffff':'#ffdc85',.47*Math.sin(u*Math.PI));c.restore()
    }
    for(let i=0;i<35;i++){
     let u=wrap(i*.173+T*.52,1),a=i*2.4+T*5.6,r=(42+u*42);
     let x=Math.sin(a)*r,y=688-u*280+Math.cos(a)*11;
     c.globalAlpha=Math.sin(u*Math.PI)*.82;
     if(ice&&i%3===0)snowflake(x,y,3+i%6,'#efffff');
     else {c.beginPath();c.ellipse(0,y,r,11,0,a,a+.51);c.strokeStyle=ice?'#edffff':'#ffda84';c.lineWidth=1+i%3;c.stroke()}
    }break
   }
   case 3:
    for(let j=0;j<4;j++)weatherArt(0,437+j*73+drift,half*2,.92,0,j%2?-1:1);
    break;
   case 5:
    for(let i=0;i<3;i++){
     let u=wrap(T*.91+i/3,1),x=(i-1)*48;
     weatherArt(x,375+u*310,52,Math.sin(u*Math.PI)**.45);
     if(u>.75)pic('blast'+Math.min(5,Math.floor((u-.75)*24)),x,663,87)
    }break;
   case 6:
    for(let i=0;i<18;i++){
     const u=wrap(i/18+T*.3,1);
     glow(Math.sin(phase+i)*49,699-u*290,38+14*Math.cos(i),col,.47*Math.sin(u*Math.PI))
    }
    weatherArt(drift,540+Math.sin(T*2)*49,170,.87,.13*Math.sin(T));
    break;
   case 7:
    for(let i=0;i<3;i++){
     let w=113+25*Math.sin(T*5+i*2);
     weatherArt((i%2?1:-1)*17,476+87*i,w,.89,0,i===1?-1:1)
    }break;
   case 8:
    for(let j=0;j<27;j++){
     const u=wrap(j/27+T*.53,1);
     glow(Math.cos(phase+j)*u*75,550+(j%2?1:-1)*u*151,4+j%8,col,.9)
    }
    weatherArt(0,550+Math.sin(T*2)*40,171+drift,.94,T*.91);
    break;
   case 9:
    weatherArt(drift,554,222+drift,.94,.06*Math.sin(T*4));break
  }
 }
 c.globalAlpha=1;
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1);c.translate(half,0);
  const g=c.createLinearGradient(-23,0,4,0);
  g.addColorStop(0,col+'00');g.addColorStop(.85,col+(warn?'7a':'9a'));g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(-23,403,27,307);
  c.globalAlpha=warn?.65+.32*Math.sin(T*13):.88;
  if(warn)c.setLineDash([14,9]);
  line(0,404,0,710,'#100e32',5);line(0,404,0,710,col,2.6);c.setLineDash([]);
  for(let j=0;j<4;j++){
   const y=427+j*79+Math.sin(phase)*3;
   shape([0,y-10,-14,y,0,y+10,0,y+4,-5,y,0,y-4],col,'#171638',1.6)
  }c.restore()
 }
 c.restore()
}
function hazardPlate(){
 const h=hazard;if(!h||won||!lvl)return;
 const col=stormColors[lvl],warn=h.delay>0;
 const fraction=clamp(warn?h.delay/(lvl===9?.92:1.4):h.duration/(lvl===2?4:2.25),0,1);
 c.save();c.translate(1010,243);c.lineJoin='round';
 const g=c.createLinearGradient(0,-26,0,26);
 g.addColorStop(0,'#494974');g.addColorStop(.43,'#232349');g.addColorStop(1,'#0a0c26');
 const outline=[21,-25,212,-25,229,-12,219,16,207,25,20,25];
 shape(outline,g,'#08091c',8);shape(outline,null,col,2);
 line(36,-21,210,-21,'#a9b9e4',1.5);
 c.fillStyle='#0b0d28';c.beginPath();c.arc(16,0,34,0,Math.PI*2);c.fill();
 ring(16,0,32,'#485282',3);
 c.beginPath();c.arc(16,0,31,-Math.PI/2,Math.PI*(2*fraction-.5));c.strokeStyle=col;c.lineWidth=4;c.stroke();
 let art=I['weather'+lvl];weatherArt(16,0,49*Math.min(1,art.width/art.height));
 text(stormNames[lvl].toUpperCase(),134,-8,17,'#ffffff');
 text((warn?'DODGE  ':lvl===2?'FROST  ':'ACTIVE  ')+Math.ceil((warn?h.delay:h.duration)*10)/10+'s',134,11,15,col);
 c.restore()
}
function fire(a,target,angle,speed,enemy,gun,dmg,origin){
 if(enemy&&a.lock)target=a.lock;let q=Math.atan2(target.y-a.y,target.x-a.x)+angle;
 shots.push({x:a.x,y:a.y,vx:speed*Math.cos(q),vy:speed*Math.sin(q),enemy,gun,dmg,life:2.8,q,origin:origin||(enemy?(a.big?'boss':a.side?'sidekick':'minion'):'player'),hit:new Set()})
}
function attack(e){
 if(!e.big){
 let count=e.side?3:e.kind===2?2:1;
 for(let n=0;n<count;n++)fire(e,P,(n-(count-1)/2)*.23,212+rate()*90,true,[1,5,4,6,2,5,6,3,7,6][lvl],e.side?12:9);
 e.fire=e.side?1.75:3.9;e.lock=null;e.pulse=.16;
 if(e.side)tone(580,295,.12,.028);return
 }
 // Boss volleys share the same warning ring but vary by highway.
 if(e.big){
  e.volley=(e.volley||0)+1;
  if((lvl===0||lvl===6)&&e.volley%3===1)enemy();
  if(lvl===3||(lvl===9&&e.volley%2===1))for(let sign of [-1,1]){
   const decoy={x:640+sign*345,y:245};
   fx('blast',decoy.x,decoy.y,90);fire(decoy,P,0,290,true,6,12,'boss')
  }
  if(lvl===5||lvl===7)for(let i=0;i<5;i++){
   const x=215+i*210+(e.volley%2)*85;
   fire({x,y:195},{x,y:620},0,265,true,lvl===5?5:3,13,'boss')
  }
  if(lvl===8)for(let i=0;i<10;i++)fire(e,P,e.volley*.37+i*Math.PI/5,180,true,7,12)
 }

 const n=e.big?([3,3,5,3,5,5,5,7,7,7][lvl]+(lvl===9&&e.hp<e.max*.4?2:0)):1;
 for(let i=0;i<n;i++)fire(e,P,(i-(n-1)/2)*.21,245+rate()*90,true,e.big?[1,2,4,6,5,5,6,3,7,6][lvl]:1,e.big?17:11)
 e.lock=null;e.pulse=.24;tone(130,63,.22,.05);
 e.fire=lvl===9?(e.hp/e.max>.66?1.14:e.hp/e.max>.33?.94:.76):Math.max(.88,1.5-rate()*.5)
}
function shoot(){
 let nearest=null,min=Infinity;
 for(let e of M){let d=dist(e,P)*(e.side?.72:1);if(d<min&&!e.dead){min=d;nearest=e}}
 if(!nearest)return;
 let g=P.gun;
 P.fire=[.205,.105,.30,.085,.19,.44,.18,.16,.065][g]/(P.buffs['energy-drink']?1.3:1)/(P.buffs.overdrive?1.2:1);
 let a={x:P.x+44*actorScale,y:P.y-42*actorScale};
 for(let o of g===2?[-.24,-.12,0,.12,.24]:[0])fire(a,nearest,o,1200,false,g,[22,19,12,16,32,87,30,32,15][g]*(P.buffs.overdrive?1.8:1));
 tone(670,250,.05,.012)
}
function update(dt){
 T+=dt;t+=dt;road+=dt*1.22;noticeTime-=dt;
 for(let f of effects)f.a+=dt;effects=effects.filter(f=>f.a<f.life);
 if(won){
 transition-=dt;if(transition<=0){
 if(!mode||mode===1&&stage===9)return finish(mode?'Final Horizon cleared':'Blitz cleared');
 stage++;P.hp=Math.min(100,P.hp+24);P.bombs=Math.min(3,P.bombs+1);enter()
 }return
 }
 if(mode===0&&T+1e-8>=45){T=45;return finish('Time up')}
 if(T-lastKill>3)combo=0;
 for(let k of ['cd','dash','inv','gunTime','fire'])P[k]=Math.max(0,P[k]-dt);
 if(!P.gunTime)P.gun=0;
 for(let k in P.buffs)if((P.buffs[k]-=dt)<=0)delete P.buffs[k];
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 let x=down('d','arrowright')-down('a','arrowleft'),y=down('s','arrowdown')-down('w','arrowup');
 if(drag){x=drag.x-P.x;y=drag.y-P.y}
 let len=Math.hypot(x,y),speed=dt*(P.buffs['energy-drink']?690:500);
 if(P.freeze>0){P.freeze-=dt;speed*=.65}if(len>.1){P.dx=x/len;P.dy=y/len}
 if(P.dash>0)speed=dt*1320;else if(drag)speed=Math.min(len,speed);else if(!len)speed=0;
 P.y=clamp(P.y+P.dy*speed,467,657);let edge=(P.y-392)*2.63-28;P.x=clamp(P.x+P.dx*speed,640-edge,640+edge);
 weather(dt);
 if(P.hp<=0)return finish('Out of health');
 const slow=P.buffs['frost-core']?.53:1;
 if(!boss){
 if(t+1e-8>=(mode===0?29:mode===1?approach[lvl]:21))enemy(true);
 else if((spawn-=dt)<=0){enemy();spawn=Math.max(.47,1.02-rate()*.42)}
 }
 if((drop-=dt)<=0){
 drop=mode?3.3:2.7;let k=P.hp<47&&Math.random()<.55?'watermelon':Math.random()<.5?'w'+Math.floor(rand(1,9)):items[Math.floor(rand(0,items.length))];
 loot.push({x:rand(495,785),y:392,k,v:rand(-65,65)})
 }
 for(let a of loot){
 let d=dist(a,P);
 if(d<69){collect(a.k);a.dead=true}
 else if(P.buffs.magnet||d<138){a.x+=(P.x-a.x)*dt*6;a.y+=(P.y-a.y)*dt*6}
 else{a.y+=dt*116;a.x+=dt*a.v}
 }
 loot=loot.filter(a=>!a.dead&&a.y<770);
 for(let e of M){
 if(e.dead)continue;
 let step=dt*slow*(e.chill>0?.55:1);e.age+=step;e.flash-=dt;e.chill=(e.chill||0)-dt;e.pulse=Math.max(0,(e.pulse||0)-dt);
 if(e.side){
 e.x=640+e.side*(695-244*Math.min(1,e.age/.86)+Math.max(0,e.age-3.8)*330);
 e.y=360+45*Math.sin(e.age*2.2);
 if(e.age>4.65)e.dead=true
 }else if(e.big){
 e.x=640+Math.sin(e.age*(.84+lvl*.045))*262;e.y=241+Math.cos(e.age*2)*27;
 if([0,1,4].includes(lvl))e.y+=Math.max(0,Math.sin(e.age*1.4))**9*234;
 }else{
 let z=e.age*(.22+rate()*.07);e.y=387+z*380;e.x=640+e.aim*(.19+z*.85)+Math.sin(e.age*4)*e.kind*23;e.r=27+z*38
 }
 if(dist(P,e)<(e.r+26)*actorScale){hurt(16);if(!e.big)e.dead=true}
 if(e.y>790)e.dead=true;
 if(!e.dead){
 e.fire-=step;
 if(e.fire<.52&&!e.lock)e.lock={x:P.x,y:P.y};
 if(e.fire<=0)attack(e)
 }
 }
 if(P.hp<=0)return finish("Out of health");if(!P.fire)shoot();
 for(let s of shots){
 let step=s.enemy?dt*slow:dt;s.x+=s.vx*step;s.y+=s.vy*step;s.life-=step;
 if(P.hp<=0||won)break; if(s.enemy){if(dist(s,P)<incomingRadius){if(lvl===2&&!P.inv&&!P.buffs["energy-shield"])P.freeze=.65;hurt(s.dmg);s.life=0}continue}
 for(let e of M)if(!e.dead&&!s.hit.has(e)&&dist(s,e)<e.r+10){
 s.hit.add(e);damage(e,s.dmg);
 if(s.gun===4)e.chill=.6;
 if(s.gun===5||s.gun===6){for(let u of M)if(u!==e&&dist(e,u)<(s.gun===5?165:260))damage(u,s.dmg*.65);if(s.gun===5)fx('blast',s.x,s.y,144)}
 if(s.gun!==7){s.life=0;break}
 }
 }
 M=M.filter(e=>!e.dead);shots=shots.filter(s=>s.life>0&&s.x>-60&&s.x<1340&&s.y>-60&&s.y<770);
 if(P.hp<=0)finish('Out of health')
}
function pic(k,x,y,w,h=w*I[k].height/I[k].width){c.drawImage(I[k],x-w/2,y-h/2,w,h)}
function text(s,x,y,z=24,col='#fff'){
 c.font='italic 900 '+z+'px Arial';c.lineJoin='round';c.textBaseline='middle';c.textAlign='center';c.strokeStyle='#0b0a28';c.lineWidth=z*.22;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)
}
function ring(x,y,r,col,w=4){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
function bar(k,x,y,w,f){
 pic(k,x,y,w);c.save();c.beginPath();c.rect(x-w/2,0,w*(k==='boss'?.031+.938*f:.203+.734*f),720);c.clip();if(f>0)pic((k==='health'&&f<.3?'critical':k)+'-fill',x,y,w);c.restore()
}
function hud(){
 bar('health',145,46,264,P.hp/100);bar('armour',118,99,207,P.arm/100);
 pic('score',1138,86,240);text(score,1176,87,33);
 text('Ⅱ',967,36,33);pic('clock',849,39,137);text(mode===0?Math.max(0,Math.ceil(45-T)):mode===1?(boss?'BOSS':Math.ceil(approach[lvl]-t)):Math.floor(T),867,40,mode===1&&boss?19:26)
 text((mode===2?'WAVE '+(stage+1):mode===0?'BLITZ':'LV '+(stage+1))+'  /  '+levels[lvl].toUpperCase(),525,37,22,'#fff6bc')
 if(boss&&!won){bar('boss',640,110,388,boss.hp/boss.max);text(bosses[lvl].toUpperCase(),640,77,23)}
 if(combo>=3){pic('combo',1185,169,130);text('×'+combo,1185,157,31,'#ffed65')}
 let x=40;for(let k in P.buffs){pic(k,x,157,48);text(Math.ceil(P.buffs[k]),x,187,18);x+=56}
 pic('w'+P.gun,88,623,104);text(weapons[P.gun]+(P.gun?' '+Math.ceil(P.gunTime)+'s':''),119,687,21)
 pic('dash-'+(P.dash?'pressed':P.cd?'cooldown':'ready'),1050,634,120);
 pic('grenade-'+(!P.bombs?'cooldown':P.press>T?'pressed':'ready'),1196,627,135);
 if(P.cd)text(P.cd.toFixed(1),1050,624,25);text(P.bombs,1239,581,30,'#ffe85b')
 if(noticeTime>0)text(notice,640,won?175:203,28,'#fff08a')
}
function aim(e){
 let x=e.lock.x,y=e.lock.y,f=clamp(1-e.fire/.52,0,1),boss=e.big,flank=e.side,color=boss?bossBolts[lvl][0]:flank?sideColors[lvl]:'#ff9585';
 c.save();c.lineCap='round';c.lineJoin='round';
 if(boss){
  // Wide solid double rail and shrinking four-pronged target are boss-only.
  c.globalAlpha=.28;line(e.x,e.y,x,y,'#140b30',12);
  c.globalAlpha=.7;line(e.x,e.y,x,y,color,5);
  c.globalAlpha=.87;line(e.x,e.y,x,y,'#fff6e7',1.4);
  let r=26+16*(1-f);c.globalAlpha=.9;
  c.strokeStyle=color;c.lineWidth=3.6;
  for(let i=0;i<4;i++){let a=i*Math.PI/2;c.beginPath();c.arc(x,y,r,a+.18,a+1.38);c.stroke()}
  for(let i=0;i<4;i++){let a=i*Math.PI/2;line(x+Math.cos(a)*(r-4),y+Math.sin(a)*(r-4),x+Math.cos(a)*(r+7),y+Math.sin(a)*(r+7),'#fff4e6',2.8)}
  ring(x,y,6,color,2)
 }else if(flank){
  c.setLineDash([4,10]);c.globalAlpha=.85;line(e.x,e.y,x,y,color,2.8);c.setLineDash([]);
  let r=17+11*(1-f);shape([x,y-r,x+r,y,x,y+r,x-r,y],null,'#1b1838',5);shape([x,y-r,x+r,y,x,y+r,x-r,y],null,color,2);ring(x,y,3,'#fff0b6',1.5)
 }else{
  c.globalAlpha=.56;c.setLineDash([5,9]);line(e.x,e.y,x,y,color,1.8);c.setLineDash([]);ring(x,y,11+e.fire*13,color,1.8)
 }
 c.restore()
}
function enemyCharge(e){
 let isBoss=e.big,col=isBoss?bossBolts[lvl][0]:e.side?sideColors[lvl]:'#ff9585';
 if(e.side||(!e.lock&&!e.pulse))return;
 let r=e.r+(isBoss?22:9),p=e.pulse||0,f=e.lock?clamp(1-e.fire/.52,0,1):0;
 c.save();
 if(e.lock){c.globalAlpha=.4+.36*f;c.strokeStyle=col;c.lineWidth=isBoss?4:2;
  if(isBoss){c.beginPath();c.ellipse(e.x,e.y,r,r*.67,0,Math.PI*.05,Math.PI*.95);c.stroke();c.beginPath();c.ellipse(e.x,e.y,r+7,(r+7)*.67,0,Math.PI*.08,Math.PI*.92);c.stroke()}
 }
 if(p>0){c.globalAlpha=p/(isBoss?.24:.16);let rr=(isBoss?50:23)*(1+(1-c.globalAlpha)*.55);glow(e.x,e.y,rr,col,.6);ring(e.x,e.y,rr*.65,col,isBoss?4:2)}
 c.restore()
}
function hostileShot(s){
 if(s.origin==='minion')c.scale(.92,.92);
 else c.scale(.95,.84);
 const origin=s.origin||'minion';
 c.lineJoin='round';c.lineCap='round';
 if(origin==='boss'){
  c.scale(.9,.9);
  let [col,core]=bossBolts[lvl],length=66;
  let trail=c.createLinearGradient(0,-6,0,length);trail.addColorStop(0,col+'d9');trail.addColorStop(.35,col+'89');trail.addColorStop(1,col+'00');
  shape([-11,-7,-8,12,-3,length,4,length-13,11,12,11,-7],trail);
  glow(0,0,26,col,.61);
  let body=c.createLinearGradient(-15,-12,15,14);body.addColorStop(0,core);body.addColorStop(.33,col);body.addColorStop(1,'#632666');
  // Broad armored arrowhead, split fins and bright faceted core.
  shape([0,-23,13,-10,17,8,7,4,0,15,-7,4,-17,8,-13,-10],body,'#201234',3.7);
  shape([0,-18,9,-5,0,9,-9,-5],core,col,1.4);
  shape([0,-14,3,-4,0,3,-3,-4],'#fff');
  line(-9,-3,-13,4,core,1.5);line(9,-3,13,4,core,1.5);
  c.globalAlpha=.85;line(-5,16,-2,35,core,1.8);line(5,16,2,35,core,1.8);c.globalAlpha=1
 }else if(origin==='sidekick'){
  let col=sideColors[lvl],tail=c.createLinearGradient(0,0,0,25);tail.addColorStop(0,col+'b0');tail.addColorStop(1,col+'00');
  shape([-4,0,-2,25,2,25,4,0],tail);glow(0,0,15,col,.38);shape([0,-15,8,-4,6,8,0,12,-6,8,-8,-4],col,'#281b31',2.6);
  shape([0,-9,3,-3,0,4,-3,-3],'#fff8d1');line(-5,10,-2,14,col,1.5);line(5,10,2,14,col,1.5)
 }else{
  // Ordinary minion pellets stay small and circular.
  glow(0,0,13,'#ff8062',.35);c.fillStyle='#fc7859';c.beginPath();c.arc(0,0,8.2,0,Math.PI*2);c.fill();ring(0,0,8.2,'#391830',2.7);
  c.fillStyle='#ffebbf';c.beginPath();c.arc(-2,-3,3,0,Math.PI*2);c.fill()
 }
}
function sidekick(e){
 const key=lvl===4?'cactus':'wing'+lvl,im=I[key];
 const size=[144,135,131,152,124,143,128,125,143,134][lvl];
 const w=size*actorScale*Math.min(1,im.width/im.height);
 const charge=e.lock?clamp(1-e.fire/.52,0,1):0;
 c.save();c.translate(e.x,e.y);c.scale(-e.side,1);
 c.rotate(.055*Math.sin(e.age*5)-.1*(e.pulse||0)/.16);
 if(lvl===0||lvl===3||lvl===5){
  for(let i=0;i<3;i++)glow(-w*.27-i*7,17+i*2,18-i*3,lvl===3?'#ff78ef':'#79eaff',.5)
 }
 glow(0,0,97,"#fff4ba",.58);
 pic(key,0,0,w);
 if(charge||e.pulse){
  let x=w*.39,y=9;
  glow(x,y,13+charge*18,'#ffbf52',.82);
  if(e.pulse)pic('blast'+Math.min(5,Math.floor((.16-e.pulse)*35)),x,y,44)
 }
 c.restore()
}
function draw(){
 const base='r'+lvl;
 pic(base+0,640+(state==='play'?(640-P.x)*.028:0),360,1312,738);c.save();c.translate(0,392);c.scale(1,328/416);c.translate(0,-304);pic(base+1,640,360,1280,720);
 for(let j=2;j<=3;j++){
 const zoom=1+(road*(j===2?2.3:1.5)%1)*(j===2?.23:.59);
 c.save();c.translate(640,304);c.scale(zoom,zoom);pic(base+j,0,56,1280,720);c.restore()
 }
 c.restore();if(state==='home'||state==='end'){
 pic('front',961,367+Math.sin(performance.now()/415)*7,525);return
 }
 paintHazard();
 for(let e of M)if(e.lock)aim(e);
 for(let a of loot){ring(a.x,a.y,38,'#68ffff');pic(a.k,a.x,a.y,61)}
 for(let e of M){
 let w=(e.big?246:e.r*2.25)*actorScale;
 if(e.flash>0)c.globalAlpha=.76;
 if(e.side)sidekick(e);
 else pic(e.big?'b'+lvl:'e'+lvl+e.kind,e.x,e.y,w);c.globalAlpha=1;
 enemyCharge(e)
 }
 for(let s of shots){
 c.save();c.translate(s.x,s.y);c.rotate(s.q+Math.PI/2);
 if(s.enemy)hostileShot(s);else pic('s'+s.gun,0,0,22,42);c.restore()
 }
 c.save();c.translate(P.x,P.y);c.scale(actorScale,actorScale);c.translate(-P.x,-P.y);
 if(P.dash>0){c.globalAlpha=.3;pic('rear',P.x-P.dx*80,P.y-P.dy*80,108);c.globalAlpha=1}
 if(P.freeze>0)ring(P.x,P.y,81,"#77fbff",5);if(P.inv||P.buffs['energy-shield'])ring(P.x,P.y,77,'#74ffff',6)
 pic('p'+Math.floor(T*12)%6,P.x,P.y,154);
 const gunWidth=[48,58,66,58,56,66,56,56,68][P.gun];
 pic('held'+P.gun,P.x+45,P.y-26+(P.fire>.06?3:0),gunWidth);c.restore()
 for(let f of effects)pic(f.n+Math.min(5,Math.floor(f.a/f.life*6)),f.x,f.y,f.w)
 hazardPlate();hud()
}
function advance(now){
 if(state!=='play')return false;
 // Consume elapsed play time in collision-safe steps, even after a delayed frame.
 let dt=(now-previous)/1000;
 if(dt>0)previous=now;
 while(dt>0&&state==='play'){let step=Math.min(1/60,dt);update(step);dt-=step}
 return state==='play'
}
function frame(now){
 advance(now);
 if(state!=='pause')draw();requestAnimationFrame(frame)
}
function coords(e){let r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*720/r.height}}
cv.onpointerdown=e=>{
 if(e.button!==0||!advance(performance.now()))return;
 let a=coords(e);
 if(a.x>915&&a.x<1016&&a.y<83)return pause();
 if(a.y>551&&a.x>982)return a.x>1120?grenade():dash();
 if(drag)return;
 cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,...a}
}
cv.onpointermove=e=>{if(drag?.id===e.pointerId)Object.assign(drag,coords(e))}
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='p'||k==='escape'){state==='pause'?resume():pause();return}
 if(state!=='play'){
 if(k==='enter'&&e.target.tagName!=='BUTTON'&&state!=='load')state==='pause'?resume():begin(state==='home'?0:mode);
 return
 }
 if(!advance(performance.now()))return;
 keys.add(k);
 if(k===' '){e.preventDefault();grenade()}if(k==='shift')dash()
})
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
Promise.all(Object.entries(files).map(async ([k,url])=>{let im=new Image();im.src=url;await im.decode();I[k]=im})).then(()=>{home();requestAnimationFrame(frame)}).catch(e=>{$('h1').textContent='LOAD ERROR';console.error(e)})

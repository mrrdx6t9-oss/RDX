
const $=id=>document.getElementById(id), board=$('board'),modal=$('modal');
const names=['Blaster','Grenade','Vest','Apple','Drink','Boot'], colors=['#23dbfd','#ff842e','#b58aff','#ff4258','#acf138','#ffd235'];
const paths=[
'<path d="M5 14H57V31H34L29 37H23L19 51H7L13 31H5Z"/><path fill="#174776" d="M15 34H23L19 46H11ZM45 15H51V30H45Z"/><path d="M16 9H31V14H16Z"/>',
'<circle cx="45" cy="14" r="8" fill="none"/><path d="M21 23V12H40V23M18 12H39L53 34" fill="#ffd79b"/><rect x="11" y="20" width="40" height="37" rx="15"/><path d="M12 33H50M12 44H50M25 21L23 55M37 21L39 55" fill="none" stroke="#a83818"/>',
'<path d="M10 8L23 5Q32 27 41 5L54 8 51 25 57 30 53 56H11L7 30 13 25Z"/><path d="M32 17V55M11 34H26V46H11M53 34H38V46H53" fill="#7649c7"/><path d="M16 13L19 24M48 13L45 24" stroke="white"/>',
'<path d="M32 23Q32 9 43 5" fill="none"/><path d="M33 17Q14 21 13 5Q31 2 33 17" fill="#96ed40"/><path d="M32 21C9 8 0 33 16 53Q22 60 32 55Q46 62 52 47C65 19 45 12 32 21Z"/><path d="M16 34Q16 26 23 26" stroke="white" fill="none"/>',
'<g transform="rotate(13 32 32)"><rect x="16" y="6" width="32" height="52" rx="8"/><path d="M18 12H46M18 52H46"/><path d="M32 17L22 35H31L28 47 43 27H34L39 17Z" fill="#245230" stroke="none"/></g>',
'<path d="M6 14H29L35 29 55 37Q61 39 58 51H6Z"/><path d="M6 44Q34 49 59 44V53H6Z" fill="white"/><path d="M23 39L31 31M34 41L41 34M6 24H18" stroke="#c36a10"/>'
];
function icon(t){return '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="'+colors[t]+'" stroke="#130f32" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+paths[t]+'</g><path d="M17 21l6 -2" stroke="white" opacity=".6" stroke-width="3" stroke-linecap="round"/></svg>'}
let a=[],counts,points,best=0,active=false,busy=false,paused=false,start,freeze,over=0,sel=-1,cursor=-1,last,chain,peak,sound=true,ctx,drag,tip=[],round=0;
try{best=Number(localStorage.picoBest)||0}catch{}
const cells=Array.from({length:49},(_,i)=>{let e=document.createElement('div');board.append(e);e.dataset.i=i;return e});
const x=i=>i%7,y=i=>Math.floor(i/7),adj=(i,j)=>i>=0&&i<49&&j>=0&&j<49&&Math.abs(x(i)-x(j))+Math.abs(y(i)-y(j))===1;
const tile=()=>({t:Math.floor(Math.random()*6),s:''}), swap=(i,j)=>[a[i],a[j]]=[a[j],a[i]];
function matches(){
 let groups=[];
 function add(g,type){
 let hits=groups.filter(h=>g.some(i=>h.ids.includes(i)));
 let ids=[...new Set([...g,...hits.flatMap(h=>h.ids)])];
 groups=groups.filter(h=>!hits.includes(h));groups.push({ids,type:hits.length?'bomb':type})}
 for(let d of [1,7])for(let i=0;i<49;i++){
 let g=[i],t=a[i].t;if((d===7||x(i))&&a[i-d]?.t===t)continue;
 for(let j=i+d;j<49&&(d===7||x(j))&&a[j].t===t;j+=d)g.push(j);
 if(g.length>=3)add(g,g.length>=5?'prism':g.length===4?(d===1?'row':'col'):'')}
 // A line takes precedence over an overlapping square.
 for(let k=0;k<41;k++){
   if(x(k)===6)continue;
   let square=[k,k+1,k+7,k+8];
   if(square.every(n=>a[n].t===a[k].t)&&!groups.some(g=>g.ids.some(n=>square.includes(n))))
     groups.push({ids:square,type:'fly'});
 }
 return groups
}
function moves(limit=1){
 let found=[];
 for(let i=0;i<49;i++)for(let j of [i+1,i+7]){
   if(j>=49||!adj(i,j))continue;
   let special=a[i].s==='prism'||a[j].s==='prism'||(a[i].s&&a[j].s);
   if(!special&&a[i].t===a[j].t)continue;
   swap(i,j);let ok=special||matches().length;swap(i,j);
   if(ok)found.push([i,j]);
   if(found.length>=limit)return found;
 }
 return found;
}
function move(){return moves()[0]||[]}
function seed(){
 do{
   a=[];
   for(let i=0;i<49;i++){
     let v;
     do{v=tile()}while(
       (x(i)>1&&a[i-1].t===v.t&&a[i-2].t===v.t)||
       (i>=14&&a[i-7].t===v.t&&a[i-14].t===v.t)||
       (i>=8&&x(i)>0&&[1,7,8].every(d=>a[i-d].t===v.t)));
     a.push(v)
   }
 }while(moves(5).length<5)
}
// On scarce boards, try one small change that creates choices, never a free match.
function assist(){
 let initial=moves(4).length;
 if(initial>=4)return;
 for(let n=0;n<20;n++){
   let k=Math.floor(Math.random()*49);
   if(a[k].s)continue;
   let old=a[k];a[k]=tile();
   if(!matches().length&&moves(4).length>=Math.min(4,initial+2)){
     fx(cells[k],[{filter:'brightness(2)'},{}],180);return
   }
   a[k]=old;
 }
 if(!initial){seed();pop(22,'Shuffle!')}
}
function novaBadge(){
 return '<svg class="nova" viewBox="0 0 64 64" aria-hidden="true"><path d="M34 25 Q33 5 48 13" stroke="#fff5ac" stroke-width="5" fill="none"/><path fill="#ff9135" d="M22 15H39V26H22Z" stroke="#230c34" stroke-width="3"/><circle cx="29" cy="40" r="21" fill="#230e43" stroke="#ff7834" stroke-width="4"/><circle cx="29" cy="40" r="16" fill="#621645"/><path d="M14 38Q17 25 30 25" fill="none" stroke="#fff5cf" stroke-width="3" stroke-linecap="round"/><path fill="#ffc937" d="M29 26 33 35 43 32 37 41 43 49 33 46 29 55 25 46 15 49 21 41 15 32 25 35Z"/><circle cx="29" cy="40" r="5" fill="white"/><path class="spark" fill="#fff673" d="M49 0 52 9 62 6 56 14 64 19 53 18 50 27 47 18 39 20 44 13 39 6 47 9Z"/><circle cx="50" cy="13" r="3" fill="white"/></svg>'
}
function blastArea(k){
 return cells.map((_,n)=>n).filter(n=>Math.max(Math.abs(x(n)-x(k)),Math.abs(y(n)-y(k)))<=1)
}
let preview=-1;
function previewBlast(k){
 const next=a[k]?.s==='bomb'?k:-1;
 if(next===preview)return;
 if(preview>=0)blastArea(preview).forEach(n=>cells[n].classList.remove('range'));
 preview=next;
 if(preview>=0)blastArea(preview).forEach(n=>cells[n].classList.add('range'))
}
function novaBlast(k,gone){
 const area=blastArea(k)
 for(const n of area){
   gone.add(n);
   const r=cells[n].getBoundingClientRect(),flash=document.createElement('div');
   flash.className='novaFlash';
   Object.assign(flash.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   document.body.append(flash);
   fx(flash,[{opacity:0,transform:'scale(.35)'},{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.95)'}],n===k?145:230);
   setTimeout(()=>flash.remove(),235)
 }
 tone(115)
}
function mark(s,i=0){
 if(s==="prism")return `<svg class="prism" viewBox="0 0 100 100"><defs>
<linearGradient id="orb${i}rain" x1="15%" y1="10%" x2="80%" y2="94%"><stop stop-color="#ff297a"/><stop offset=".18" stop-color="#ff8f22"/><stop offset=".32" stop-color="#fff73b"/><stop offset=".47" stop-color="#2cff98"/><stop offset=".61" stop-color="#00ecff"/><stop offset=".76" stop-color="#4161ff"/><stop offset=".89" stop-color="#a024ff"/><stop offset="1" stop-color="#ff23b1"/></linearGradient>
<radialGradient id="orb${i}gloss" cx=".36" cy=".27" r=".76"><stop stop-color="white" stop-opacity=".68"/><stop offset=".48" stop-color="white" stop-opacity="0"/><stop offset=".86" stop-color="#200060" stop-opacity=".48"/><stop offset="1" stop-color="#fba6ff" stop-opacity=".6"/></radialGradient>
<radialGradient id="orb${i}halo"><stop stop-color="#ff40ff"/><stop offset=".76" stop-color="#914aff" stop-opacity=".85"/><stop offset="1" stop-color="#7227ff" stop-opacity="0"/></radialGradient></defs>
<circle cx="50" cy="50" r="50" fill="url(#orb${i}halo)"/><circle cx="50" cy="50" r="37" fill="url(#orb${i}rain)" stroke="white" stroke-width="2"/>
<circle cx="50" cy="50" r="36.5" fill="url(#orb${i}gloss)"/>
<path d="M23 37 Q32 20 50 21" fill="none" stroke="white" stroke-width="6" stroke-linecap="round" opacity=".88"/>
<path d="M12 55 C-9 92 102 42 88 34 C113 43 -14 104 12 55" fill="#fff"/>
<path fill="white" d="M77 5 80 17 93 21 80 24 77 37 74 24 62 21 74 17ZM25 69 28 78 37 81 28 84 25 93 22 84 13 81 22 78Z"/>
<circle cx="21" cy="46" r="3" fill="#fff"/></svg>
`;
 if(s==='bomb')return novaBadge();
 if(s==='fly')return '<svg class="bug" viewBox="0 0 60 60"><g stroke="#141030" stroke-width="3"><path d="M25 19 18 6M35 19 42 6"/><g fill="#9fffff"><ellipse cx="15" cy="29" rx="13" ry="9" transform="rotate(35 15 29)"/><ellipse cx="45" cy="29" rx="13" ry="9" transform="rotate(-35 45 29)"/></g><rect x="21" y="24" width="18" height="30" rx="9" fill="#ffe543"/><path d="M22 36H38"/><rect x="18" y="13" width="24" height="16" rx="7" fill="#37396c"/></g><path stroke="#afffff" stroke-width="5" d="M24 21H36"/></svg>';
 if(s==='row'||s==='col')return '<svg class="bolt '+s+'" viewBox="0 0 60 60"><path d="M1 37 34 17 30 28 59 23 25 44 29 33Z" fill="#fff566" stroke="#392054" stroke-width="2" stroke-linejoin="round"/></svg>';
 return ''
}
function fire(k,s){
 let r=cells[k].getBoundingClientRect(),e=document.createElement('div');
 e.className='electric '+s;
 let left=s==='row'?cells[y(k)*7].getBoundingClientRect().left:r.left;
 let top=s==='col'?cells[x(k)].getBoundingClientRect().top:r.top;
 Object.assign(e.style,{left:left+'px',top:top+'px',width:(s==='row'?cells[y(k)*7+6].getBoundingClientRect().right-left:r.width)+'px',height:(s==='col'?cells[x(k)+42].getBoundingClientRect().bottom-top:r.height)+'px'});
 document.body.append(e);fx(e,[{transform:'scale(.1)'},{transform:'scale(1)'},{opacity:0}],240);setTimeout(()=>e.remove(),245)
}
function seek(k,gone){
 const priority=n=>Math.max(0,6-counts[a[n].t])*10+(a[n].s?4:0);
 const target=a.map((_,n)=>n).filter(n=>!gone.has(n)).sort((u,v)=>priority(v)-priority(u))[0];
 if(target===undefined)return;
 gone.add(target);
 let r=cells[k].getBoundingClientRect(),end=cells[target].getBoundingClientRect(),e=document.createElement('div');
 e.className='wing';e.innerHTML=mark('fly');
 Object.assign(e.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 document.body.append(e);
 let dx=end.left-r.left,dy=end.top-r.top;
 fx(e,[{},{transform:'translate('+dx/2+'px,'+(dy/2-45)+'px) scale(1.35)'},{transform:'translate('+dx+'px,'+dy+'px)'}],230);
 setTimeout(()=>e.remove(),235);return target
}
function tone(f){if(!sound||!ctx)return;let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.16);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.17)}
let gearState='';
function writeText(id,value){
 const el=$(id);
 if(el.textContent!==value)el.textContent=value
}
function draw(){
 cells.forEach((e,i)=>{
  let {t,s}=a[i];
  const classes='tile'+(i===sel?' sel':'')+(i===cursor?' on':'')+(tip.includes(i)?' hint':'');
  if(e.className!==classes&&e.className!==classes+' range'){
   e.className=classes+(e.classList.contains('range')?' range':'')
  }
  if(e.dataset.v===t+s)return;
  e.dataset.v=t+s;
  e.title=s==='prism'?'Prism Orb • Swap to clear a colour':names[t]+' '+(s==='bomb'?'Nova Bomb • 3×3':s);e.innerHTML=icon(t)+mark(s,i)});
 previewBlast(sel>=0?sel:cursor);
 const state=counts.map(n=>Math.min(n,6)).join('');
 if(state!==gearState){
 gearState=state;
 $('gear').innerHTML=counts.map((n,t)=>'<div title="'+names[t]+'" class="gear '+(n>=6?'got':'')+'">'+icon(t)+(n>=6?'✓':n+'/6')+'</div>').join('');
 }
 writeText('score',points.toLocaleString());writeText('best',best.toLocaleString());
}
let regular=0;
function award(raw,now){
 // Preserve full early scores, taper long runs without a ceiling.
 const curve=n=>n<=2100?n:2100+Math.round(580*Math.log1p((n-2100)/580));
 const before=curve(regular);
 regular+=raw;
 let earned=Math.max(1,curve(regular)-before);
 if(!over&&counts.every(n=>n>=6)){
  over=now+5000;
  earned+=500+1200;
 }
 return earned
}
let frame;
function stopTick(){
 if(frame!=null)cancelAnimationFrame(frame);
 frame=null
}
function reset(){
 stopTick();
 document.querySelectorAll?.('.burst,.electric,.novaFlash,.wing').forEach(e=>e.remove());
 for(const el of [...cells,$('hero')])el.getAnimations?.().forEach(anim=>anim.cancel());
 regular=0;seed();counts=names.map(()=>0);points=over=chain=peak=0;sel=cursor=-1;drag=null;tip=[];$('badge').innerHTML='';draw()}
reset();window.onload=()=>$('loader')?.remove();setTimeout(()=>$('loader')?.remove(),2500)
function begin(){if(active)return;try{ctx??=new AudioContext();ctx.resume()}catch{}
 round++;active=true;busy=paused=false;reset();start=last=performance.now();document.body.classList.add('active');$('play').disabled=true;$('play').textContent='Round live';board.focus({preventScroll:true});tone(540);tick()}
$('play').onclick=begin;
function dialog(label,h,content,action){$('eyebrow').textContent=label;$('title').textContent=h;$('details').innerHTML=content;$('again').textContent=action;modal.showModal()}
function finish(){
 if(window.parent && window.parent!==window) window.parent.postMessage({type:'pico:score',score:points},location.protocol==='file:'?'*':location.origin)
 stopTick();active=busy=false;drag=null;sel=cursor=-1;tip=[];round++;document.body.classList.remove('active');board.classList.remove('hot');$('play').disabled=false;$('play').textContent='Play again';let record=points>best;best=Math.max(best,points);try{localStorage.picoBest=best}catch{}draw();tone(880);dialog(record?'New booth record':'Time’s up',points.toLocaleString()+' pts','<p>Gear '+counts.filter(n=>n>=6).length+'/6 · Best chain '+peak+(over?'<br>6/6 bonus included · +500 +1,200':'')+'<br>Booth best '+best.toLocaleString()+'</p>','Play again ↻')}
function tick(){if(!active||paused)return;let now=performance.now(),left=Math.max(0,45000-now+start);
 writeText('clock','0:'+String(Math.ceil(left/1000)).padStart(2,'0'));$('fill').style.transform='scaleX('+left/45000+')';$('fill').style.background=left<10000?'#ff5673':'var(--ice)';
 if(!left){finish();return}
 if(!busy&&sel<0&&!drag&&!tip.length&&now-last>2000){tip=move();draw()}
 board.classList.toggle('hot',now<over);writeText('status',now<over-3200?'6/6  +500  +1,200':now<over?'2× Overdrive • '+Math.ceil((over-now)/1000)+'s':busy&&chain?'Chain '+chain:tip.length?'Try these two':left<10000?'Final rush!':'Match 3 to equip');
 frame=requestAnimationFrame(tick)}
function pause(){if(modal.open)return;if(active){stopTick();paused=true;freeze=performance.now();drag=null}
 dialog('Pico’s wardrobe',active?'Paused':'How to play','<p>Drag or tap neighbours to line up 3 identical items. Keyboard: move with arrows, select with Space, then press a direction to swap.</p><p>4 in a line makes a directional bolt. A 2×2 square makes a firefly that seeks missing gear. L or T creates a Nova Bomb. Select it to see its 3×3 range, then match its original item to detonate. Match these again to trigger them. Swap a five-in-line Prism Orb with any item to clear its colour.</p><p>Six of each gear type earns +500 and an extra +1,200 once, plus 5 seconds of double points. P pauses.</p>',active?'Resume':'Got it')}
$('help').onclick=pause;$('again').onclick=()=>modal.close();modal.onclose=()=>{if(paused){let delta=performance.now()-freeze;start+=delta;last+=delta;if(over)over+=delta;paused=false;frame=requestAnimationFrame(tick)}else if($('again').textContent.includes('again'))begin()};
$('audio').onclick=()=>{$('audio').textContent=(sound=!sound)?'Sound on':'Muted';tone(660)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause()})
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function fx(e,k,d){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)e.animate(k,{duration:d,easing:'ease-out'})}
function pop(i,str){let r=cells[i].getBoundingClientRect(),e=document.createElement('span');e.className='burst';e.style.left=r.x+'px';e.style.top=r.y+'px';e.textContent=str;document.body.append(e);fx(e,[{transform:'scale(.6)'},{transform:'translateY(-42px)',opacity:0}],600);setTimeout(()=>e.remove(),610)}
async function play(i,j){
 if(!active||paused||busy||!adj(i,j)||performance.now()-start>=45000)return;
 let id=round;async function ready(ms){await wait(ms);while(paused&&id===round)await wait(40);return id===round&&performance.now()-start<45000}
 busy=true;drag=null;sel=-1;chain=0;tip=[];draw();
 for(let [u,v] of [[i,j],[j,i]])fx(cells[u],[{}, {transform:'translate('+(x(v)-x(u))*105+'%,'+(y(v)-y(u))*105+'%)'}],92)
 if(!await ready(92))return;
 swap(i,j);draw();let groups=matches(),both=a[i].s&&a[j].s,star=[i,j].find(k=>a[k].s==='prism');
 if(both||star!==undefined){let other=star===i?j:i;groups=[{ids:star===undefined?[i,j]:a.map((v,k)=>k).filter(k=>k===star||a[k].t===a[other].t||a[other].s==='prism'),type:''}]}
 if(!groups.length){tone(130);if(!await ready(90))return;swap(i,j);draw()}
 while(groups.length){
 chain++;peak=Math.max(chain,peak);let gone=new Set(groups.flatMap(g=>g.ids)),create=new Map(),bonus=0;
 for(let g of groups)if(g.type){let k=[j,i,...g.ids].find(k=>g.ids.includes(k)&&!a[k].s);if(k!=null)create.set(k,g.type);bonus+=({fly:40,bomb:80,row:40,col:40,prism:150})[g.type]}
 let flights=0;
 const pair=chain===1&&both&&[i,j].some(n=>a[n].s==='fly');
 if(pair){
   let cargo=a[i].s==='fly'?a[j].s:a[i].s;
   let origin=a[i].s==='fly'?i:j;
   if(cargo==='prism'){
     for(let n of gone)if(!a[n].s)a[n].s='fly';
   }else{
     let target=seek(origin,gone);flights++;
     if(cargo==='fly'){seek(origin,gone);seek(origin,gone)}
     else if(target!==undefined){a[target].s=cargo; a[a[i].s==='fly'?j:i].s=''}
   }
 }
 for(let k of gone){let {s,t}=a[k];if(!s)continue;
 if(s==='fly'){if(!pair||k!==i&&k!==j){seek(k,gone);flights++}continue}
 if(s==='prism'){
   tone(1050);
   for(const n of gone)fx(cells[n],[{boxShadow:'inset 0 0 0 3px #ffee55'},{boxShadow:'inset 0 0 18px #14fbff,0 0 10px #ff40ff'},{}],235);
 }
 if(s==='bomb'){novaBlast(k,gone);continue}
 if(s==='row'||s==='col')fire(k,s);
 a.forEach((v,n)=>{let dx=Math.abs(x(n)-x(k)),dy=Math.abs(y(n)-y(k));if(s==='row'&&!dy||s==='col'&&!dx||s==='prism'&&star!==k&&v.t===t)gone.add(n)})}
 let pts=gone.size*20+bonus;
 for(let k of gone){let t=a[k].t;if(++counts[t]===6){pts+=100;$('badge').innerHTML=icon(t);fx($('hero'),[{transform:'scale(.93)'},{transform:'scale(1.08)'},{}],300)}
 fx(cells[k],[{filter:'brightness(2.3)'},{transform:'scale(.15)',opacity:0}],140)}
 let now=performance.now();pts=Math.round(pts*Math.min(3,1+.25*(chain-1)))*(now<over?2:1);
 pts=award(pts,now);
 points+=pts;pop(groups[0].ids[1]??i,'✦ +'+pts);tone(400+chain*90);draw();
 if(!await ready(flights?235:140))return;
 for(let k of gone)if(create.has(k))a[k].s=create.get(k);else a[k]=null;
 for(let col=0;col<7;col++){let dest=42+col;for(let k=dest;k>=0;k-=7)if(a[k]){a[dest]=a[k];if(dest!==k)fx(cells[dest],[{transform:'translateY(-65%)'},{}],125);dest-=7}
 for(;dest>=0;dest-=7){a[dest]=tile();fx(cells[dest],[{opacity:0,transform:'translateY(-55%)'},{}],125)}}
 draw();if(!await ready(125))return;groups=matches();star=undefined
 }
 assist();draw()
 busy=false;last=performance.now()
}
function select(k){last=performance.now();tip=[];if(adj(sel,k)){let old=sel;sel=-1;return play(old,k)}else sel=sel===k?-1:k;draw()}
board.onpointerover=e=>{if(sel<0&&!busy)previewBlast(Number(e.target.closest('.tile')?.dataset.i))};
board.onpointerleave=()=>previewBlast(sel>=0?sel:cursor);
board.onpointerdown=e=>{if(!active||paused||busy||!e.isPrimary||e.button!==0)return;let k=Number(e.target.closest('.tile')?.dataset.i);if(!Number.isInteger(k))return;cursor=-1;drag=[k,e.clientX,e.clientY,e.pointerId];board.setPointerCapture(e.pointerId)};
board.onpointercancel=e=>{if(drag?.[3]===e.pointerId)drag=null};
board.onpointerup=e=>{if(!drag||drag[3]!==e.pointerId||!e.isPrimary||!active||paused||busy)return;let [k,l,h]=drag,dx=e.clientX-l,dy=e.clientY-h;drag=null;if(Math.max(Math.abs(dx),Math.abs(dy))<cells[0].offsetWidth*.27)return select(k);let dest=k+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):7*Math.sign(dy));if(adj(k,dest))play(k,dest);else draw()};
document.onkeydown=e=>{if(modal.open){if(e.key.toLowerCase()==='p'&&!e.repeat&&paused)modal.close();return}
 if(!active||e.target?.tagName==='BUTTON'&&[' ','Enter'].includes(e.key))return;if(e.key.toLowerCase()==='p'){if(!e.repeat)pause();return}
 let d=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7})[e.key];
 if(!d&&![' ','Enter'].includes(e.key))return;e.preventDefault();if(busy||paused)return;if(cursor<0)cursor=sel>=0?sel:24;if(!d)return select(cursor);
 if(adj(cursor,cursor+d)){last=performance.now();tip=[];cursor+=d;if(sel>=0)select(cursor);else draw()}}

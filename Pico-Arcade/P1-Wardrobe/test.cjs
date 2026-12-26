let els={};function el(){return {style:{},dataset:{},classList:{contains(){return false},add(){},remove(){},toggle(){}},append(){},remove(){},focus(){},animate(){},getBoundingClientRect(){return{x:0,y:0}},showModal(){this.open=true},close(){this.open=false;this.onclose()}}}
let window={},document={getElementById:id=>els[id]??=el(),createElement:el,body:el(),addEventListener(){}},requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial},cancelAnimationFrame=id=>frames.delete(id),matchMedia=()=>({matches:false}),localStorage={},setTimeout=fn=>queueMicrotask(fn)
let now=0,serial=0
const frames=new Map(), performance={now:()=>now}
const assert=require('assert')
eval(require('fs').readFileSync(require.resolve('./game.js'),'utf8')+ `
;(async()=>{
for(let n=0;n<100;n++){seed();assert(!matches().length);assert(moves(5).length===5)}
for(let [ids,kind] of [[[0,1,2,3,4],'prism'],[[0,7,14,21,28],'prism'],[[0,7,14,15,16],'bomb'],[[0,1,2,7,14],'bomb'],[[0,1,2,9,16],'bomb'],[[2,9,14,15,16],'bomb'],[[0,1,7,8],'fly'],[[0,1,2,3],'row'],[[0,7,14,21],'col']]){
 a=Array.from({length:49},(_,i)=>({s:'',t:(x(i)+y(i)*2)%5}))
 ids.forEach(i=>a[i].t=5);assert.equal(matches()[0].type,kind);assert.deepEqual(matches()[0].ids.slice().sort(),ids.slice().sort())
}
begin()
assert.equal(cells.length,49)
assert.equal(frames.size,1)
for(let n=0;n<10;n++){
 pause();assert.equal(frames.size,0)
 now+=1000;modal.close();assert.equal(frames.size,1)
}
assert.equal(now-start,0)
function step(ms){
 now+=ms
 const callbacks=[...frames.values()]
 frames.clear()
 callbacks.forEach(fn=>fn())
}
step(2001);assert.deepEqual(tip,move())
assert.equal($('clock').textContent,'0:43')
a=Array.from({length:49},(_,i)=>({s:'',t:(x(i)+2*y(i))%6}))
assert.equal(moves().length,0)
assist();assert(move().length===2&&!matches().length)
reset()
counts.fill(6);assert.equal(award(60,100),1760);assert.equal(award(60,200),60)
assert.equal(over,5100)
assert.equal(award(60,5200),60)
reset();assert.equal(regular,0);assert(mark('prism').includes('rain'))
counts.fill(5)
for(let i=0;i<6;i++)a[i].t=i
a[0].s='prism';a[1].s='prism'
const first=play(0,1)
for(let n=0;n<20;n++)play(1,2)
await first
assert.equal(over,now+5000)
assert.equal(points,1700+(regular<=2100?regular:2100+Math.round(580*Math.log1p((regular-2100)/580))))
assert(!busy)
assert(counts.every(n=>n>=6))
for(const delay of [4999,5000]){
 reset()
 counts.fill(6);award(60,now)
 now+=delay
 a[0].s='prism';a[1].s='prism'
 const pending=play(0,1)
 // Inspect the first clear before refill and random cascades.
 await wait(1);await Promise.resolve()
 assert.equal(counts.reduce((sum,n)=>sum+n,0),36+49)
 assert.equal(regular,60+49*20*(delay<5000?2:1))
 await pending
}
console.log('Timers, hints, dead board, rapid input and Overdrive boundaries OK')
assert(counts.reduce((x,y)=>x+y,0)>=49)
reset();console.log("Prism, double orb, bonus and reset OK")
assert(mark('bomb').includes('class="nova"'))
for(let [k,expected] of [[24,9],[0,4],[21,6],[48,4]]){
 let gone=new Set();novaBlast(k,gone);assert.equal(gone.size,expected)
}
console.log("Nova badge, L orientations, center and edge blasts OK")
for(const [left,right,expected] of [['row','col',13],['row','row',7],['col','col',14],['bomb','bomb',6]]){
 reset()
 a[0].s=left;a[1].s=right
 const action=play(0,1)
 await wait(1);await Promise.resolve()
 assert.equal(counts.reduce((sum,n)=>sum+n,0),expected)
 await action
 assert(!matches().length)
}
for(let cargo of ['row','col','bomb','fly','prism']){
 a[0].s='fly';a[1].s=cargo;let prev=points;await play(0,1);assert(points>prev);assert(!matches().length)
}
console.log('100 openings, shapes and firefly combos OK')
for(let n=0;n<250;n++){let prev=points;let [u,v]=move();assert(adj(u,v));await play(u,v);assert(points>prev);assert(!matches().length);assert(!busy)}
console.log('250 moves',points,peak,counts)
pause();assert(paused);modal.close()
step(44999-(now-start));assert(active)
const stale=play(...move())
step(1);assert(!active&&!busy);assert.equal(frames.size,0)
assert.equal(localStorage.picoBest,points)
modal.close();assert(active&&points===0)
const opening=JSON.stringify(a)
await stale
assert.equal(JSON.stringify(a),opening);assert.equal(frames.size,1)
let [u,v]=move();cursor=u;document.onkeydown({key:' ',preventDefault(){}});document.onkeydown({key:v-u===1?'ArrowRight':'ArrowDown',preventDefault(){}});while(busy)await wait(1);assert(points>0);console.log('keyboard OK')
})()`)

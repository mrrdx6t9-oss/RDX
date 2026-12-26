'use strict'
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const {join}=require('node:path')
let now=0,seed=2026
const math=Object.create(Math)
math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const nodes={},handlers={}
const element=()=>({
 clientWidth:1280,clientHeight:720,blur(){},setPointerCapture(){},
 getContext:()=>({setTransform(){}}),
 getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})
})
const sandbox=vm.createContext({
 Math:math,window:{},devicePixelRatio:1,localStorage:{},
 document:{querySelector:s=>nodes[s]??=element(),addEventListener(){}},
 performance:{now:()=>now},addEventListener:(name,fn)=>handlers[name]=fn,
 requestAnimationFrame(){},Image:class{decode(){return new Promise(()=>{})}}
})
const run=source=>vm.runInContext(source,sandbox)
for(const file of ['assets.js','game.js'])run(fs.readFileSync(join(__dirname,file),'utf8'))
for(const path of run('Object.values(files)'))assert(fs.statSync(join(__dirname,path)).size>0)
const {begin,advance,pause,hit,finish,addTarget}=sandbox
const step=ms=>advance(now+=ms)
const key=key=>handlers.keydown({key,preventDefault(){}})
const foe=(l=0,name='shade')=>({l,name,y:400,hits:2,enemy:true,age:0,duration:2,height:400,blink:0})
const pickup=name=>hit({l:0,y:400,name})
const pointer=(kind,x,y=400)=>nodes.canvas['onpointer'+kind]({pointerId:1,button:0,clientX:x,clientY:y})
const check=expr=>assert(run(expr),expr)

begin()
check('remaining===45&&new Set(order).size===3&&hp===100')
for(const stage of [0,1,2]){
 check('phase==='+stage)
 run('targets=[];nextBonus=44')
 addTarget()
 check('spawn===.85-phase*.14&&targets[0].duration===2.65-phase*.32')
 run('targets=[];spawn=60')
 step(14999)
 check('state==="play"')
 step(1)
}
check('state==="end"&&remaining===0')
key('Enter')
const t=foe()
hit(t);assert.equal(t.hits,1);check('score===0')
hit(t);hit(t);check('score===60&&chain===1')
pause();step(5000);key('p');step(100)
check('chain===1&&Math.abs(remaining-44.9)<1e-8')
hit(foe(),true);check('score===125&&chain===2')
hit({l:1,y:400,host:true});check('score===25&&chain===0')
hit({l:1,y:400,host:true});check('score===0')
hit(foe(),true);step(2801);check('chain===0')
for(const [name,cost] of [['scruff',0],['fang',16],['shade',10]]){
 const enemy=foe(0,name);enemy.age=1.99
 run('targets=[];spawn=10;hp=100;targets').push(enemy)
 step(20);assert.equal(run('hp'),100-cost)
}
run('hp=50;score=0')
pickup('apple');check('hp===72&&score===30')
pickup('watermelon');check('hp===100&&score===60')
for(const name of run('powers')){
 begin();run('spawn=20')
 pickup(name)
 const a=foe(),b=foe(1)
 run('targets').push(a,b)
 if(name==='frost-core'){
  step(100);assert(Math.abs(a.age-.056)<1e-8)
 }else{
  hit(a)
  if(name==='overdrive'){assert.equal(a.hits,1);hit(a);check('score===120')}
  else{assert(a.dead);assert.equal(!!b.dead,name==='nova-grenade')}
 }
 run('targets=[]')
 step(name==='frost-core'?5899:5999)
 check('power!==""&&energy>0')
 step(1);check('power===""&&energy===0')
}
begin()
const enemies=[foe(),foe(1),foe(2)]
run('targets').push(...enemies)
pointer('down',100);pointer('up',345)
assert.equal(enemies[0].hits,1)
pointer('down',243);pointer('up',243)
assert(enemies[0].dead)
key('k');key('2');assert(enemies[1].dead)
pointer('down',920);pointer('move',1150);pointer('up',920)
assert(enemies[2].dead)
run('hp=1;targets=[];spawn=10;targets').push({...foe(),age:1.99})
step(20);check('state==="end"&&hp===0&&best===195&&Number(localStorage.picoSkillsBest)===195')
key(' ');check('score===0&&hp===100&&chain===0&&peak===0&&!power&&!targets.length&&!effects.length&&!drag&&best===195')
for(let i=0;i<60;i++)hit(foe(),true)
check('score>5000&&chain===60')
finish()
console.log('Timing, phases, hits, health, powers, controls, combo, best and restart passed')

// Synthetic player attempts each visible target once, at a fixed reaction height.
for(const accuracy of [.8,.95,1]){
 const scores=[]
 let survived=0
 for(let n=0;n<100;n++){
  begin()
  const list=run('()=>targets')
  while(step(50)){
   for(const target of list()){
    if(target.y>525||target.tried||target.dead)continue
    target.tried=true
    if(target.host||math.random()>accuracy)continue
    hit(target);if(target.enemy&&!target.dead)hit(target)
   }
  }
  scores.push(run('score'));if(run('hp'))survived++
 }
 scores.sort((a,b)=>a-b)
 console.log({accuracy,survived,min:scores[0],median:(scores[49]+scores[50])/2,max:scores[99],
  inRange:scores.filter(n=>n>=2000&&n<=5000).length})
}

'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')

// Execute the shipped scripts without starting the browser animation loop.
let now = 0
const nodes = {}, listeners = {}
const element = () => ({
  children: [], append(b) { this.children.push(b) },
  replaceChildren() { this.children = [] }, getContext() { return {} },
  getBoundingClientRect() { return {left: 0, top: 0, width: 640, height: 360} },
  setPointerCapture() {}
})
const game = vm.createContext({
  document: {querySelector: s => nodes[s] ??= element(), createElement: element, addEventListener() {}},
  window: {}, localStorage: {}, performance: {now: () => now},
  Image: class {decode() {return new Promise(() => {})}},
  addEventListener: (name, fn) => listeners[name] = fn
})
const run = source => vm.runInContext(source, game)
for (const file of ['assets.js', 'game.js']) run(fs.readFileSync(path.join(__dirname, file), 'utf8'))
const files = run('Object.values(files)')
for (const file of files) assert(fs.statSync(path.join(__dirname, file)).size > 0)
const check = expr => assert(run(expr), expr)
const step = ms => game.advance(now += ms)
const key = key => listeners.keydown({key, target: {}, preventDefault() {}})
const tap = (x, y, id = 1) => nodes.canvas.onpointerdown({clientX:x/2, clientY:y/2, pointerId:id, button:0})
const {begin, pause, resume, grenade, dash, collect, hurt, update} = game

begin(0)
step(550)
check('Math.abs(T-.55)<1e-8')
pause()
step(5000)
resume()
check('Math.abs(T-.55)<1e-8')
run('P.inv=100')
step(28449)
check('!boss')
step(1)
check('boss && boss.hp===1140')
run('P.fire=100;shots=[];boss.hp=100000')
step(15999)
check('state==="play"')
now++
key(' ')
check('state==="end" && T===45 && P.bombs===3')
key('Enter')
check('score===0 && stage===0 && T===0 && !M.length && !shots.length && !effects.length')

begin(0)
run('enemy();Object.assign(M[0],{age:2.56,aim:0,kind:0});attack(M[0])')
grenade()
check('shots.length===0 && score===30 && P.bombs===2')
step(10)
check('P.hp===100 && M.length===0')
run('spawn=drop=100')
step(3001)
check('combo===0')
begin(0)
key('d');step(100);listeners.keyup({key:'d'})
check('Math.abs(P.x-690)<.01')
tap(470,550)
step(50)
check('P.x<690')
tap(1050,630,2)
hurt(10)
check('P.dash>0 && P.hp===100 && drag.id===1')
nodes.canvas.onlostpointercapture({pointerId:1})
tap(1196,627)
check('!drag && P.bombs===2')
tap(967,36)
check('state==="pause"')
key('p')
check('state==="play" && !keys.size')

begin(1)
run('stage=2;score=850;enter();P.hp=1;P.dx=1;P.fire=.3;P.press=1;hazard={x:P.x,width:174,delay:0,tick:0,duration:1};loot.push({x:P.x,y:P.y,k:"apple"});points(10)')
step(10)
check('state==="end" && P.hp===0 && score>850')
nodes.div.children.find(b => b.textContent==='Checkpoint').onclick()
check('stage===2 && score===850 && earned===0 && P.hp===100 && !P.fire && !P.press && P.dx===0 && P.dy===-1')
run('hazard={x:P.x,width:174,delay:0,tick:0,duration:1}')
step(10)
check('P.hp===96 && P.freeze>0')
dash();step(50);check('P.hp===96')

begin(0)
collect('armour-vest');hurt(60)
check('P.hp===90 && P.arm===0')
collect('apple');check('P.hp===100')
run('spawn=drop=flankAt=100')
collect('energy-shield');collect('overdrive');collect('w8')
step(5001)
check('!P.gun && !P.buffs["energy-shield"] && P.buffs.overdrive>0')
step(2000)
check('!P.buffs.overdrive')
for (let gun=0;gun<9;gun++) {
  begin(0)
  collect('w'+gun)
  run('enemy();shoot()')
  check('shots.length>0 && shots.every(s=>s.gun===P.gun && s.origin==="player")')
}
for (const distance of [36,35.99]) {
  begin(0)
  run('fire({x:P.x+'+distance+',y:P.y},P,0,0,true,1,9)')
  step(10)
  assert.equal(run('P.hp'), distance===36?100:91)
}

// Suppress unrelated spawns and damage to isolate schedules and score caps.
begin(1)
for (const [level,seconds] of [7,7,7,10,10,10,12,12,12,15].entries()) {
  assert.equal(run('lvl'),level)
  run('spawn=drop=flankAt=100;P.inv=100;P.fire=100;P.hp=60;P.cd=100')
  for(let i=1;i<seconds*60;i++) update(1/60)
  check('!boss')
  update(1/60)
  check('boss && boss.big')
  if(level===9) check('P.hp===90 && P.cd===0')
  run('attack(boss)')
  check('shots.length>=3 && shots.every(s=>s.origin==="boss")')
  run('points(999);points(999);damage(boss,99999);damage(boss,99999)')
  assert.equal(run('score'),(level+1)*950+(level===9?1500:0))
  // Stop exactly at entry, before any tick of the next approach.
  for(let i=0;i<83 && run('won && state==="play"');i++) update(1/60)
}
check('state==="end" && score===11000 && localStorage.picoP3_1===11000')
begin(2)
run('stage=9;enter();enemy(true);damage(boss,99999)')
step(1400)
check('stage===10 && lvl===0 && score===1050 && state==="play"')
run('finish("Test")')
check('localStorage.picoP3_2===1050 && localStorage.picoP3_1===11000')
console.log('Passed: '+files.length+' assets, Blitz timing, input, damage, buffs, weapons, checkpoint, 10 bosses, scoring and Endless rollover')

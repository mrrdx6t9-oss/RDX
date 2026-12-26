// Integration logic fixtures, no browser engine or physical device required.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const root = path.resolve(__dirname,'..')
class Element {
  constructor(tag='div') { this.tagName=tag; this.children=[]; this.textContent=''; this.hidden=false; this.open=false; this.events={}; this.attrs={}; this.contentWindow={} }
  append(...children) { this.children.push(...children); for (const c of children) if(c instanceof Element)c.parent=this }
  replaceChildren(...children) { this.children=[];this.append(...children) }
  setAttribute(key,value) { this.attrs[key]=value }
  addEventListener(key,fn) {this.events[key]=fn}
  focus(){}
  select(){}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
  showModal(){this.open=true}
  close(){this.open=false}
}
const cards=Array.from({length:3},()=>new Element('button'))
const nodes=new Map()
const el=selector=>{if(!nodes.has(selector))nodes.set(selector,new Element());return nodes.get(selector)}
const values=new Map()
const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))}
const handlers={}
const context={localStorage:storage,window:{addEventListener:(key,fn)=>handlers[key]=fn},location:{origin:'http://localhost:8766',protocol:'http:'},
  history:{state:null,pushState(state){this.state=state},back(){this.state=null}},
  document:{querySelector:el,querySelectorAll:()=>cards,createElement:tag=>new Element(tag),addEventListener(){}},
}
vm.createContext(context)
vm.runInContext(fs.readFileSync(path.join(root,'arcade.js'),'utf8'),context)
const scoreKey='picoArcade.ranks.v1'
const read=()=>JSON.parse(storage.getItem(scoreKey))
const submit=(score,mode=0,origin=context.location.origin,source=el('#session').children.find(n=>n.tagName==='iframe')?.contentWindow)=>handlers.message({source,origin,data:{type:'pico:score',score,mode}})
el('#nickname').value='Ritam'
el('#rename').onsubmit({preventDefault(){}})
for(let i=0;i<3;i++){
  cards[i].onclick()
  assert.equal(el('#session').children[0].src,'P'+(i+1)+'-'+['Wardrobe','Skills','Adventure'][i]+'/index.html')
  for(let mode=0;mode<=(i===2?2:0);mode++)submit(100+i+mode,mode)
  submit(999,9)
  submit(999,0,'http://other.example')
  submit(999,0,context.location.origin,{})
  submit(-1)
  el('#back').onclick()
  assert.equal(el('#session').children.length,0)
}
assert.deepEqual(read().map(r=>r[0].score),[100,101,102,103,104])
assert.ok(read().every(r=>r.length===1&&r[0].name==='Ritam'))
cards[0].onclick()
for (let score=1; score<=7;score++)submit(score*100)
assert.deepEqual(read()[0].map(r=>r.score),[700,600,500,400,300])
el('#back').onclick()
submit(9999)
assert.equal(read()[0][0].score,700)

const displayNodes=new Map()
const displayEl=s=>{if(!displayNodes.has(s))displayNodes.set(s,new Element());return displayNodes.get(s)}
const displayHandlers={}
const second={localStorage:storage,window:{addEventListener:(key,fn)=>displayHandlers[key]=fn},
  document:{querySelector:displayEl,createElement:t=>new Element(t),addEventListener(){},fullscreenEnabled:false}}
vm.createContext(second)
vm.runInContext(fs.readFileSync(path.join(root,'leaderboard.js'),'utf8'),second)
const board=displayEl('#boards')
assert.equal(board.children.length,5)
assert.equal(board.children[0].children[1].children.length,5)
assert.equal(board.children[0].children[1].children[0].children[1].textContent,'700')
const records=read()
records[0].unshift({name:'<b>Safe text</b>',score:10000})
storage.setItem(scoreKey,JSON.stringify(records))
displayHandlers.storage({key:scoreKey})
const first=board.children[0].children[1].children[0]
assert.equal(first.children[0].textContent,'<b>Safe text</b>')
assert.equal(first.children[1].textContent,'10,000')
storage.setItem(scoreKey,'malformed JSON')
displayHandlers.storage({key:scoreKey})
assert.equal(board.children[0].children[1].children[0].children[1].textContent,'—')
console.log('Launcher/display logic fixtures passed: five boards, source and score validation, top five, abort, live storage event, malformed data and name text rendering.')

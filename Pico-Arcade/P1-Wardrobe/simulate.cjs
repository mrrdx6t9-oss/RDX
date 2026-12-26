let els={};function el(){return {style:{},dataset:{},classList:{contains(){return false},add(){},remove(){},toggle(){}},append(){},remove(){},focus(){},animate(){},getBoundingClientRect(){return{x:0,y:0}},showModal(){this.open=true},close(){this.open=false;this.onclose()}}}
let window={},document={getElementById:id=>els[id]??=el(),createElement:el,body:el(),addEventListener(){}},requestAnimationFrame=()=>1,cancelAnimationFrame=()=>{},matchMedia=()=>({matches:false}),localStorage={},setTimeout=fn=>queueMicrotask(fn)
// Local repeatable random stream shared by board generation and move choice.
const initialSeed=Number(process.argv[2]??2026)>>>0
let state=initialSeed
const Math=Object.create(globalThis.Math)
Math.random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
let time=0,performance={now:()=>time}
eval(require('fs').readFileSync(require.resolve('./game.js'),'utf8')+ `
;(async()=>{
let results=[]
for(let n=0;n<120;n++){
 active=false;begin()
 for(let j=0;j<12+n%13;j++){
 time=start+44000*(j+1)/(12+n%13)
 let opts=moves(6);await play(...opts[Math.floor(Math.random()*opts.length)])
 }
 results.push(points)
}
results.sort((a,b)=>a-b)
console.log({seed:initialSeed,rounds:results.length,min:results[0],median:(results[59]+results[60])/2,max:results[119],inRange:results.filter(n=>n>=2000&&n<=5000).length})
})()`)

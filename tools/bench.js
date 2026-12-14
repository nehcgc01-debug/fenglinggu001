import { Valley } from '../src/sim/valley.js'
import { Ground } from '../src/render/ground.js'
import { drawWorld } from '../src/render/world.js'
import { cell } from '../src/sim/grid.js'

const canvas=document.querySelector('canvas'),map=document.createElement('canvas')
map.width=192;map.height=144
const c=canvas.getContext('2d',{alpha:false}),mc=map.getContext('2d')
c.imageSmoothingEnabled=false
const sim=new Valley(571),previous=new Map(),particles=[]
sim.advance(480*9)
const ground=new Ground(sim)
sim.changed=()=>ground.map()
sim.redraw=cells=>ground.refresh(cells)
sim.emit=(a,img,label)=>particles.push({x:a.x,y:a.y-26,img,label,age:0})
const samples=[],undos=[]
function summary(arr){
  const sorted=arr.slice().sort((a,b)=>a-b)
  return {count:arr.length,mean:arr.reduce((a,b)=>a+b)/arr.length,p95:sorted[Math.ceil(.95*arr.length)-1],max:sorted.at(-1)}
}
function paint(){
  const cells=Array.from({length:25},(_,i)=>cell(8+(i%5)*16,8+Math.floor(i/5)*16))
  for(let i=0;i<20;i++){
    if(!sim.commands.execute({type:'water',cells}).ok)throw Error('画笔无效')
    const t=performance.now()
    if(!sim.commands.undo())throw Error('撤销失败')
    undos.push(performance.now()-t)
  }
}
let frame=0
function measure(){
  const t=performance.now()
  if(sim.remainder+1/60>=.25-1e-10){
    previous.clear()
    for(const a of [...sim.people,...sim.animals])previous.set(a.id,{x:a.x,y:a.y,move:a.move})
  }
  sim.advance(1/60)
  for(let i=particles.length-1;i>=0;i--)if((particles[i].age+=1/60)>1.65)particles.splice(i,1)
  drawWorld({c,mc,sim,ground,cx:0,cy:0,vw:canvas.width,vh:canvas.height,particles,previous,showThoughts:true})
  if(frame++>=60)samples.push(performance.now()-t)
  if(samples.length<360)return requestAnimationFrame(measure)
  paint()
  const timings={people:sim.people.length,simulationAndRenderMs:summary(samples),undoMs:summary(undos)}
  document.querySelector('#report').textContent=JSON.stringify(timings,null,2)
}
requestAnimationFrame(measure)

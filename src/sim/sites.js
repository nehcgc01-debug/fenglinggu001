import { B } from '../content/balance.js'
import { cell,X,Y,labels } from './grid.js'
import { bank,westBridge,fog } from '../story/query.js'
import { fulfill } from './wishes.js'
import { assisted,mark,respond } from './support.js'
import { divineAnswers } from '../content/wishes.js'

export function plan(s,cmd,tx){
  const {kind,cell:i}=cmd
  if(!Object.hasOwn(B.materials,kind)||!Number.isInteger(i)||i<0||i>=s.ground.length||fog(s,i))return false
  const west=s.mode==='story'&&kind==='bridge'&&westBridge.includes(i)
  if(kind==='bridge'?!['water','broken'].includes(s.ground[i]):!s.valid(kind,X(i),Y(i)))return false
  if(s.sites.some(o=>west&&o.west||o.cell===i))return false
  const [wood,stone]=B.materials[kind]
  const site={id:s.next++,cell:i,kind,west,x:west?bank.x:X(i),y:west?bank.y:Y(i),k:west?'bank':kind,
    need:{wood,stone},wood:0,stone:0}
  tx.push(s.sites,site)
  tx.ops.push(()=>{
    if(s.sites.includes(site))for(const k of ['wood','stone'])s.store[k]+=site[k]
  })
  mark(s,tx,{site:site.id})
  s.event('wood','标好了'+labels[kind]+'的蓝图',s.t,tx)
  return true
}
export function offerSites(s,p,offer){
  for(const site of s.sites){
    if(!site.assigned&&s.sites.some(o=>o.assigned)&&!p.load)continue
    const stock=s.list('home')[0]??s.list('camp')[0]??p
    const load=p.load?.id===site.id
    const busy=s.people.some(q=>q!==p&&(q.load?.id===site.id||q.worksite===site.id))
    const assigned=s.people.some(q=>q.priority==='build')||site.assigned
    const own=site.west&&p.name==='阿木'
    const material=['wood','stone'].find(k=>site[k]<site.need[k])
    const job=load?'deliver':material?'fetch':'construct'
    const reason=load?'把木石送到工地':material?'去仓房领一趟木石':'把'+labels[site.kind]+'搭起来'
    const blocked=busy?'已被别人预约':!load&&material&&!s.store[material]?'资源不足':
      !load&&assigned&&p.priority!=='build'&&!(own&&site.assigned)?'已有工匠接手':
      !load&&own&&!assigned?'阿木还在犹豫':''
    offer(job,job==='fetch'?stock:site,0,B.siteScore,reason,'build',job==='construct'?B.ai.bridgeTime:B.haulTime,
      blocked,load?B.carryBonus:own?B.craftBonus:0,site.id)
  }
}
export function workSite(s,p){
  const site=s.sites.find(o=>o.id===p.worksite)
  p.worksite=null
  if(!site){p.load=null;return}
  if(p.job==='fetch'){
    const k=['wood','stone'].find(k=>site[k]<site.need[k])
    if(k&&s.store[k])p.load={id:site.id,k,n:Math.min(B.haul,site.need[k]-site[k],s.store[k])}
    return
  }
  if(p.job==='deliver'){
    const {k,n}=p.load
    const sent=Math.min(n,s.store[k])
    s.store[k]-=sent;site[k]+=sent;p.load=null
    s.emit(p,k==='wood'?'wood':'rock0','+'+sent)
    return
  }
  const {kind,x,y}=site
  if(kind==='bridge'){
    const cells=site.west?westBridge:[site.cell]
    for(const i of cells){s.ground[i]='bridge';s.edits[i]='bridge'}
    if(site.west)s.bridgeBy=p.name
    s.redraw(cells)
  }else{
    if(!s.valid(kind,x,y,p,site))return
    s.add(kind,x,y).builder=p.name
  }
  s.sites.splice(s.sites.indexOf(site),1)
  const route=assisted(s,p.name,kind,site.id)?'paved':'alone'
  if(route==='paved')respond(s,route)
  s.builds.push({kind,by:p.name,t:s.t,route,west:site.west})
  s.replan()
  s.event('wood',p.name+'建好了'+(site.west?'西河的桥':labels[kind]))
  fulfill(s,kind,p.name,null,null,route)
  if(divineAnswers[kind])fulfill(s,divineAnswers[kind],p.name,null,null,route)
}

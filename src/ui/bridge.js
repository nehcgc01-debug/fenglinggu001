// Read only facts already visible in the village. No future scenes or hidden conditions.
export const journalCopy={draft:true,
  tabs:['山谷','记忆','回顾'],winter:'第 13 天长冬会来，持续六日。请留足粮食和柴火，替大家备好屋檐，也留出围炉相伴的夜晚。',
  quiet:'大家都在忙自己的事，去桥边走一走吧。',dusk:'天色暗下来时，今天的故事会记在这里。',
  awaiting:'还没有找回这段往事。',waiting:'木桥断了，西岸还在雾里。',ready:'木石都到齐了，等人来搭桥。'
}
export function bridgeStatus(s){
  const site=s.sites.find(o=>o.west)
  if(s.bridgeBy)return {state:'built',message:s.bridgeBy==='god'?'风托起了木桥，两岸重新相连。':s.bridgeBy+'修好了桥，两岸重新相连。'}
  if(!site)return {state:'broken',message:journalCopy.waiting}
  const worker=s.people.find(p=>p.worksite===site.id||p.load?.id===site.id)
  const lack=site.wood<site.need.wood?'wood':site.stone<site.need.stone?'stone':null
  const message=!lack?(worker?worker.name+'正在搭桥。':journalCopy.ready):
    !s.store[lack]?'仓里缺少'+(lack==='wood'?'木材':'石料')+'，还得等一等。':
    worker?worker.name+'正在为木桥备料。':'蓝图已经放好，等村民来搬木石。'
  return {state:'planned',site,message}
}

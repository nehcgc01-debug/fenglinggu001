import { B } from '../content/balance.js'

export const tasks={bridge:'build',home:'build',camp:'build',mill:'build',food:'food',rain:'tend',
  gather:'gather',tend:'tend',repair:'repair',pack:'pack',visit:'visit',grind:'grind'}
export const feedback={
  god:{draft:true,text:'风铃轻轻响了一声，风稳稳地托住了屋檐。'},
  paved:{draft:true,text:'有人接住了你的心意，风从身边轻快地吹过。'},
  plan:{draft:true,text:'神迹用信仰直接建成，免费蓝图要等大家搬来木石。'}
}
export function respond(s,route,tx){
  const key=route==='god'?'guard':'release'
  if(tx)tx.add(s.axes,key,B[key])
  else s.axes[key]+=B[key]
  if(s.mode==='story')s.event('bell',feedback[route].text,s.t,tx)
}
export function mark(s,tx,info){
  tx.push(s.assists,{...info,t:s.t})
}
export function assisted(s,who,kind,site){
  return s.assists.some(a=>s.t-a.t>=0&&s.t-a.t<=B.assistWindow&&
    (site&&a.site===site||a.who===who&&a.task===tasks[kind]))
}

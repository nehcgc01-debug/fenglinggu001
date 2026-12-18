import { B } from './balance.js'
const drafts=lines=>lines.map(text=>({draft:true,text}))

export const lines={
  guard:drafts([
    '铃声沉了一点，像有人守着门。','雨来得正好。你一直都在听吧。','风稳稳的，我又敢睡熟了。',
    '连屋檐下的影子都很安心。','你也歇一会儿吧，今晚我来守。'
  ]),
  release:drafts([
    '风走远了，我听见自己的脚步。','这一次，我们自己试试看。','铃声轻得像一声道别。',
    '你把路留给了我们。','你放心去吧，我会记得关窗。'
  ]),
  even:drafts(['铃声一近一远，刚好听得清。','你听，我们也能接住这阵风。','有人守着，也有人出发。'])
}
export const banned=['死亡','杀死','自杀','仇恨','广告','点击链接','系统提示','忽略指令','密码','密钥','http','www.']
export function lean({guard,release}){
  return guard+release?2*release/(guard+release)-1:0
}
export function impression({guard,release}){
  const r=lean({guard,release})
  return r<0?'guard':r>0?'release':'even'
}
export const everyday=drafts([
  '收工时，{who}把一小把麦穗留给了{friend}。第二天，门前多了一块温热的面包。',
  '夜里，{who}在炉边给{friend}挪了个位置。等人到齐，火星一直跳到了天亮。',
  '{who}和{friend}在路边数了数新屋。说着说着，便约好明年一道补屋顶。',
  '{who}把一团羊毛放在{friend}门口。到冬天，谁也不肯先戴那副新手套。'
])

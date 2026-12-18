import { cell } from './grid.js'
import { initPerson } from './villagers.js'

export const saveKey='windvale-game-1'
export function migrate(data){
  if(![1,2].includes(data?.version))throw new Error('不支持的存档版本')
  const copy=structuredClone(data)
  if(copy.version===1){
    copy.mode='sandbox'
    copy.version=2
    copy.rngState=copy.seed+Math.floor(copy.t)
    copy.objects=copy.objects.filter(o=>o.k!=='wheat'||!['sand','road'].includes(copy.edits[cell(o.x,o.y)]))
  }
  return copy
}
export function restore(s,data){
  const record=data&&migrate(data)
  if(record)for(const k of keys)if(Object.hasOwn(record,k))s[k]=record[k]
  s.random.restore(record?.rngState??(s.seed+Math.floor(s.t)))
  for(const p of s.people)initPerson(s,p)
}
const keys='seed next t rain people objects animals log store goal cooldown arrival ground edits mode settings faith earned axes interventions fulfilled remainder decisions departures guideStep guidedAt town hearth inn letters beats moments outing days weather firstAction assists sites builds dry lastWater fragments fired scenes bridgeBy result'.split(' ')
export function snapshot(s){
  const data={version:2,rngState:s.random.state()}
  for(const key of keys)data[key]=s[key]
  return structuredClone(data)
}

import { B } from '../content/balance.js'
import { day } from './grid.js'

export const secondsAtOne=t=>(t-B.start)/B.storyRate
export const nightOf=t=>{
  if(t%B.day>=B.ai.nightStart)return day(t)
  if(t%B.day<B.sunrise)return day(t)-1
  return null
}
export function playback(s,speed,manualNight){
  const night=nightOf(s.t)
  if(!speed||s.mode!=='story'||night==null||night===manualNight||s.settings.fastNight===false||s.scenes.length||s.result)return speed
  if(s.people.some(p=>p.wishes.length)||s.days.at(-1)?.items.some(o=>!o.done&&!o.skipped&&o.day===day(s.t)))return speed
  return Math.max(speed,B.nightRate)
}

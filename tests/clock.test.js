import {it,expect} from 'vitest'
import {B} from '../src/content/balance.js'
import {playback,secondsAtOne,nightOf} from '../src/sim/clock.js'

it('accelerates only a quiet night and respects manual speed, settings, pending scenes and dawn',()=>{
  const s={mode:'story',settings:{},t:425,days:[],people:[{wishes:[]}],scenes:[]}
  expect(playback(s,1)).toBe(3)
  expect(playback(s,0)).toBe(0)
  expect(playback(s,5)).toBe(5)
  s.people[0].wishes.push({})
  expect(playback(s,2)).toBe(2)
  s.people[0].wishes=[]
  s.days.push({items:[{day:1,done:null}]})
  expect(playback(s,1)).toBe(1)
  s.days[0].items[0].done=415
  s.scenes.push({})
  expect(playback(s,1)).toBe(1)
  s.scenes=[]
  const hold=nightOf(s.t)
  s.t=B.day+20
  expect(playback(s,2,hold)).toBe(2)
  expect(playback(s,2,null)).toBe(3)
  s.settings.fastNight=false
  expect(playback(s,2)).toBe(2)
  s.settings.fastNight=true
  s.t=B.day+B.sunrise
  expect(playback(s,2)).toBe(2)
  s.t+=B.day-B.sunrise
  s.mode='sandbox'
  expect(playback(s,1)).toBe(1)
  expect(secondsAtOne(18*B.day)).toBeGreaterThanOrEqual(3600)
  expect(secondsAtOne(18*B.day)).toBeLessThanOrEqual(5400)
})

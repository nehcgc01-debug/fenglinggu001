import {it,expect} from 'vitest'
import {B} from '../src/content/balance.js'
import {resolve,keyWishes} from '../src/story/endings.js'
import {cast} from '../src/content/characters.js'
import {lean} from '../src/content/lines.js'

it('D16 · both ties and supported personal wishes can flip echo without changing powers',()=>{
  const axes={guard:15,release:15}
  const title=(over={})=>resolve(...Object.values({held:true,bonds:100,axes,bridge:'阿木',keys:3,uses:0,...over}))
  expect(title()).toBe('回响')
  expect(title({uses:B.heavyWinter})).toBe('守望')
  expect(title({held:false})).toBe('守望')
  expect(title({axes:{release:30,guard:1}})).toBe('远风')
  expect(title({bridge:'god'})).not.toBe('回响')
  expect(title({keys:B.echoKeyWishes-1})).not.toBe('回响')
  expect(title({bonds:B.echoBonds-1})).not.toBe('回响')
  expect(title({axes:{release:0,guard:30}})).toBe('守望')
  expect(title({axes:{release:0,guard:0}})).toBe('远风')
  for(const r of [B.echoLow,B.echoHigh])
    expect(title({axes:{release:r*100,guard:100-r*100}})).toBe('回响')
  const fulfilled=cast.map(c=>({id:c.key,who:c.name,route:'paved',by:c.name}))
  expect(keyWishes({fulfilled})).toBe(5)
  fulfilled.find(w=>w.who==='阿木').by='栗子'
  expect(keyWishes({fulfilled})).toBe(4)
  for(const w of fulfilled)w.route='alone'
  expect(keyWishes({fulfilled})).toBe(0)
  expect(lean(axes)).toBe(0)
  expect(lean({release:1,guard:0})).toBe(1)
})

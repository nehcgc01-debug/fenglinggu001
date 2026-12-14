import { it,expect,vi } from 'vitest'
import { provider } from '../src/narrative/provider.js'
import { LLMProvider,validLine } from '../src/narrative/llm.js'
import { TemplateProvider } from '../src/narrative/template.js'

const event=Object.freeze({people:['阿木'],places:['河边'],tone:'even',index:0,type:'diary',activity:'visit',day:1})
const config={endpoint:'https://example.invalid/narrate',key:'test-only'}
const ok=text=>({ok:true,json:async()=>({text})})
it('defaults to offline and only sends event JSON to the configured provider',async()=>{
  expect(provider()).toBeInstanceOf(TemplateProvider)
  const request=vi.fn(async()=>ok('阿木在河边听风。'))
  const llm=new LLMProvider(config,request)
  expect(await llm.describe(event)).toBe('阿木在河边听风。')
  const [url,init]=request.mock.calls[0]
  expect(url).toBe(config.endpoint)
  expect(JSON.parse(init.body)).toEqual(event)
  expect(init.redirect).toBe('error')
  expect(init.headers.Authorization).toBe('Bearer '+config.key)
  await llm.describe({...event,type:'ending'})
  expect(request).toHaveBeenCalledTimes(1)
})
it('rejects names and places outside the event, unsafe words, unknown text and excess length',async()=>{
  const local=provider().describe(event)
  for(const text of ['月白在河边。','阿木去西岸了','顾安在青石镇。','死亡','风'.repeat(61),'','<b>风</b>',null,{}]){
    expect(validLine(text,event)).toBe(false)
    expect(await new LLMProvider(config,async()=>ok(text)).describe(event)).toBe(local)
  }
  for(const request of [async()=>{throw Error('offline')},async()=>({ok:false}),async()=>({ok:true,json:async()=>{throw Error()}})]){
    expect(await new LLMProvider(config,request).describe(event)).toBe(local)
  }
})

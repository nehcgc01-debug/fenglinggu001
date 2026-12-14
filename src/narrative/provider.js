import { TemplateProvider } from './template.js'
import { LLMProvider } from './llm.js'

/**
 * @typedef {{type:'chat'|'diary', people:string[], places:string[], day:number,
 *   activity:string, tone:string, index:number}} NarrativeEvent
 * @typedef {{describe(event:NarrativeEvent):string|Promise<string>}} NarrativeProvider
 * @returns {NarrativeProvider}
 */
export function provider(config={}){
  return config.endpoint?new LLMProvider(config):new TemplateProvider()
}

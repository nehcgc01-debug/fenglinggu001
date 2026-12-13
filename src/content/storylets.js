// First matching variant wins. Only content, never a movement script.
export const scenes={
  wake:['风','你在空村里醒来。一只风铃垂着，里面没有舌头。有人在河边喊了一声，你竟然回过头去。'],
  wood:['阿木','桥桩上有一道刻痕，正好合我的手。可我明明是头一回来。'],
  given:['阿木','一眨眼，桥就合上了。那年大雪，你也是这样，替所有人挡住了风。'],
  hand:['阿木','最后一块板，我自己钉好了。原来当年拆掉那堵墙的手，也曾这样发抖。'],
  shared:['阿木','我没敢落锤，身旁有人接了过去。那天推开风墙的，原来有那么多双手。'],
  dusk:['小禾','我总在这时候来河边。水面上有一长串灯，像有人提着家，往远处走。'],
  seed:['小禾','麦穗轻轻碰到手心。那年有人往我的口袋里塞了一把种子，说，等风停了再种。'],
  bell:['小禾','阿木把一枚木钉穿进铃里。我们试了试，河对岸也有回音。']
}
export const script=Object.fromEntries(Object.entries(scenes).map(([id,[who,text]])=>[id,{who,text,draft:true}]))
export function fragment(id,who,when,scene,extra={}){
  return {id,who,once:true,when,variants:[{if:()=>true,scene,...extra}]}
}
export const storylets=[
  fragment('木1','阿木',q=>q.time>=205,'wood'),
  {id:'木2',who:'阿木',once:true,when:q=>q.seen('木1')&&q.lastBuilder('bridge'),variants:[
    {if:q=>q.lastBuilder('bridge')==='god',scene:'given',axis:{guard:1}},
    {if:q=>q.lastBuilder('bridge')==='阿木',scene:'hand',bond:{小禾:12}},
    {if:()=>true,scene:'shared',bond:{小禾:6}}
  ]},
  fragment('禾1','小禾',q=>q.hour>=16&&q.hour<21&&q.region('小禾').includes('河边'),'dusk'),
  fragment('禾2','小禾',q=>q.seen('禾1')&&q.day>=2&&q.store.flour>0,'seed'),
  {...fragment('短线·木舌','小禾',q=>q.seen('木2')&&q.seen('禾1')&&q.bond('小禾','阿木')>0,'bell',{bond:{阿木:5}}),short:true}
]

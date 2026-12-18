export const guide=[
  ['阿木','observe','想请你点开我的面板，听听我在想什么。'],
  ['小禾','rain','新苗有些渴，能用「降雨」唤来一场雨吗？'],
  ['阿木','build','桥那边还有人在等，给我托梦建造，或在断桥放下蓝图吧。'],
  ['风','bell','看，风铃轻轻倾斜了，它会记得你回应大家的方式。']
].map(([who,kind,text])=>({who,kind,text,draft:true}))

// Hair, highlight, coat shadow, light, trim and portrait backdrop.
export const palettes={
  阿木:['#492825','#9b5134','#804128','#cb7137','#f5bd61','#709985'],
  小禾:['#35202c','#8a3b2f','#ce731f','#ffd34c','#fff0aa','#8cad65'],
  南风:['#382739','#7b4940','#265288','#479ed2','#bceef1','#dda55d'],
  白露:['#38233e','#75486e','#226466','#60c3ab','#ff7565','#809eb0'],
  月白:['#aaa4b0','#fff7da','#535282','#9083bd','#dfdcfa','#638a9e']
}
const ink='#34202a',cream='#fff4cb',skin='#ffcb90',warm='#da7854',brass='#ffbc36'
export function leads({sprite,rect,box,dot,line,oval}){
  for(const [name,[hair,light,dark,coat,trim]] of Object.entries(palettes)){
    for(let f=0;f<3;f++)for(let back=0;back<2;back++){
      sprite('lead'+name+f+back,26,30,()=>{
        const y=f?0:1,step=f===1?-1:f===2?1:0
        const r=(x,v,w,h,c)=>rect(x,v+y,w,h,c)
        const b=(x,v,w,h,c)=>box(x,v+y,w,h,c)
        for(const x of [8,14]){
          const lift=f&&(x===8)===(f===1)?2:0
          rect(x,24,5,6-lift,'#753b28')
          box(x+1,28-lift,2,1,'#bc7746')
        }
        if(name==='小禾'||name==='白露'){
          r(4,9,18,13,hair);b(5,11,2,9,light);b(19,11,1,9,light)
        }
        r(6,15,14,10,dark);b(7,17,12,5,coat);b(8,23,10,1,coat)
        for(const x of [4,18]){
          const j=16+(x===4?step:-step)
          r(x,j,4,7,dark);b(x+1,j+1,2,3,coat);b(x+1,j+4,2,2,skin)
        }
        b(9,16,8,2,trim);b(12,17,2,5,trim)
        if(name==='阿木'){
          b(7,21,12,2,hair);r(15,20,7,6,'#9c512d');b(16,21,5,2,brass)
          b(19,17,2,4,ink);b(18,17,4,2,'#9da5ac')
        }
        if(name==='南风'){
          line(7,16+y,17,24+y,ink,2);line(7,16+y,17,24+y,'#f3ae50')
          r(14,19,9,7,'#a44826');b(15,20,7,2,'#f1943a');b(18,22,2,2,cream)
        }
        if(name==='白露'){
          b(6,16,14,3,trim);b(8,16,9,1,'#ffdca3')
          r(3+step,17,5,10,trim);b(4+step,23,3,1,cream)
          b(17,19,1,3,ink);r(15,21,5,4,brass);b(14,24,7,1,ink)
        }
        if(name==='月白'){
          line(20,17+y,22+step,28,ink,2);line(20,17+y,22+step,28,'#b77237')
          r(18,16,6,4,'#c88242');b(19,20,2,2,skin)
        }
        if(name==='小禾'){
          b(8,18,3,5,cream);b(15,18,3,5,cream);r(6,22,14,4,coat)
          b(11,21,4,2,'#e87831')
        }
        r(5,5,16,11,hair);r(7,3,12,6,light)
        b(6,6,14,6,hair);b(8,5,8,2,light);b(6,7,2,3,light)
        if(!back){
          r(7,9,12,8,skin);b(8,9,10,6,skin);b(9,15,8,2,skin)
          for(const x of [10,15])b(x,11,1,3,ink)
          b(8,13,2,1,warm);b(16,13,2,1,warm)
          b(8,8,5,2,hair);b(14,8,3,1,hair)
        }else{
          b(7,8,12,6,hair);b(9,11,8,3,light);b(8,13,10,3,hair)
        }
        if(name==='阿木'){
          r(4,5,18,5,'#9d3824');b(5,6,16,2,'#ec7742')
          b(8,6,5,1,trim);r(2,7,5,5,'#ce5128');b(2+step,11,3,3,'#ad3723')
        }else if(name==='小禾'){
          r(3,9,4,12,hair);r(19,10,4,11,hair)
          if(back){r(8,11,10,10,hair);b(9,10,8,7,hair);b(10,17,6,2,light)}
          for(const [a,v] of [[14,6],[18,6],[16,4],[16,8]])b(a,v,3,3,cream)
          b(16,6,3,3,'#ff6a27');b(20,9,2,2,'#90ba3d')
        }else if(name==='南风'){
          r(4,4,18,5,dark);r(6,1,14,6,coat);b(8,2,8,1,trim)
          b(6,6,14,2,dark);r(back?5:2,7,back?16:21,3,coat)
          b(15,3,4,3,cream);b(16,4,2,2,brass)
        }else if(name==='白露'){
          r(6,1,7,5,light);b(7,5,5,1,trim);b(16,8,5,2,cream)
        }else{
          r(9,0,8,5,light);b(6,5,14,3,light);b(6,7,3,5,light);b(18,8,2,5,light)
          if(!back){b(9,10,3,1,cream);b(14,10,3,1,cream);b(11,15,4,2,light)}
        }
      })
    }
  }
}

import { Art } from './sprites.js'
import { cast } from '../content/characters.js'

// Reuse the villager palette and draw a close-up under an individual hair ornament.
export function portrait(name){
  const index=cast.findIndex(p=>p.name===name)
  if(index<0)return Art.bell.toDataURL()
  const c=document.createElement('canvas')
  c.width=32;c.height=32
  const g=c.getContext('2d')
  g.imageSmoothingEnabled=false
  g.fillStyle=['#9bb769','#5b9185','#c27f4c','#a388bc','#6379a5'][index]
  g.fillRect(0,0,32,32)
  g.drawImage(Art['person'+cast[index].v+'00'],2,0,16,16,0,0,32,32)
  for(const [x,y] of [[4,11],[6,9],[8,7],[10,9],[12,11]]){
    g.fillStyle=['#fff2a7','#9a4728','#5ce6ad','#f7dfef','#bddaff'][index]
    g.fillRect(x,y,2,2)
  }
  return c.toDataURL()
}

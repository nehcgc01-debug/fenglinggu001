export function rng(seed){
  let n=seed>>>0
  const draw=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
  draw.state=()=>n
  draw.restore=value=>{n=value>>>0}
  return draw
}

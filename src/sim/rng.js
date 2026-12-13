export function rng(n){
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}

// Intervals are simulation seconds. Seeds here never touch the village stream.
export const config=Object.freeze({
  noviceInterval:10,
  intentionInterval:30, intentionSeed:0x13a51,
  heavyInterval:360, balancedInterval:30, paveInterval:30, favorInterval:480,
  randomInterval:30, randomSeed:0x6a09e667, attentionMin:.55,
  cropCutoff:.7, lowFood:1, searchRadius:18, scales:[.7,1,1.3]
})

// One game unit is one second at 1×. All periods use simulation time.
export const B = {
  storyEvery:5, fogStep:36, duskBonus:200,craftBonus:148,helpBonus:94, bridgeDay:2,helpDay:4,bridgeWood:16,bridgeStone:6,
  unlock:{bridge:0,rain:0,grow:4,camp:4,fence:4,home:8,mill:12},
  longWinter:6,severity:1.15,heatExtra:2,winterFood:3,winterWood:4,winterBonds:45,
  weights:{food:.35,wood:.25,homes:.2,bonds:.2},hold:.62,
  day:480, step:.25, start:164, memoryLimit:30, undoLimit:50,
  faith:24, reward:4, wishInterval:60, wishWait:180,
  cost:{rain:3,grow:2,home:6,mill:5,fence:1,camp:3,bridge:3},
  guard:1, release:1, priority:115, distance:.22, jitter:16,
  housing:3, houseWood:18, houseStone:8, houseWait:72,
  maxPeople:64, maxAnimals:160, seasonDays:4,
  targets:{food:[6,8,11,6],wood:[3,4,6,5],stone:[1.5,2,3,2]},
  population:[11,15,19,14], appeal:20, arrivalEvery:165, travel:[1,1.25,1.5,4],
  heat:9, insulation:4, chill:24, coldRecovery:54,
  laying:240,shearing:480,scent:95,rabbitReach:8,biteReach:18,bite:.29,animalEvery:30,
  millRadius:165, reserveCap:11, pack:3, crateWood:2,crateStone:1,ration:4,
  upkeep:135,repairWood:3,repairStone:2, gatherEvery:72, gatherMood:8, fireBond:5,
  feelEvery:30, lowMood:16, patience:180,minPeople:4,pressure:2.3,spoilage:.25,frost:.3,
  walkTime:24,chatTime:18,nightSleep:54,
  hunger:.39, fatigue:[.24,.42], speed:18, road:1.24, rain:65,
  growth:{wheat:85,bush:130,other:230}, rainBonus:2.5, tend:.37,
  maxPath:50, ready:.85, harvest:{reap:4,pick:2,chop:3,mine:2}
}

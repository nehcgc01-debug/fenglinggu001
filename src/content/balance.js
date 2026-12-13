// One game unit is one second at 1×. All periods use simulation time.
export const B = {
  day:480, step:.25, start:164, memoryLimit:30, undoLimit:50,
  faith:24, reward:4, wishInterval:60, wishWait:180,
  cost:{rain:3,grow:2,home:6,mill:5,fence:1,camp:3,bridge:3},
  guard:1, release:1, priority:115, distance:.22, jitter:16,
  housing:3, houseWood:18, houseStone:8, houseWait:72,
  maxPeople:64, maxAnimals:160, foodTarget:8, woodTarget:80, stoneTarget:48,
  hunger:.39, fatigue:[.24,.42], speed:18, road:1.24, rain:65,
  growth:{wheat:85,bush:130,other:230}, rainBonus:2.5, tend:.37,
  maxPath:50, ready:.85, harvest:{reap:4,pick:2,chop:3,mine:2}
}

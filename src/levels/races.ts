import {item,room,rock,lava,rain,lever,thorn,gate,seal,cart,plate,lift,crab,swap,mirror,timer,spring,saw,beam,shard,wind,type Point,type Obj,type Level,type Puzzle,type Arena} from './builders.ts'

function race(name:string,par:number,gear:number,track:(y:number,id:string)=>Obj[]):Level{
 return {name,zone:4,par,gear,race:true,start:[[56,304],[56,648]],end:[[1210,304],[1210,648]],needs:'',items:[...track(304,'u'),...track(648,'v')]}
}
export const originalRaces=[
 race('Copper Sprint',7,0,(y,id)=>[rock(0,y,1280),thorn(195,y,83),lever(375,y,id),gate(574,y,id,236),crab(684,y,118),thorn(954,y,94),seal(997,y-91)]),
 race('Relay Rush',9,1,(y,id)=>[rock(0,y,442),cart(151,y,318,id),rock(661,y,619),gate(748,y,id,231),saw(851,y-39,113),thorn(1030,y,72),seal(548,y-66)]),
 race('Prism Circuit',7,3,(y,id)=>[rock(0,y,308),mirror(226,y,id),rock(607,y,673),gate(678,y,id,245),beam(852,y,280),thorn(1001,y,92),seal(464,y-95)])]

// New courses retain the original map IDs so existing records stay attached.
const lap=(n:number,m:Level):Level=>({...m,laps:n})
export const additionalRaces=[
 lap(2,race('Skyrail Switchback',19,2,(y,id)=>[
  rock(0,y,215),rock(297,y-106,202),shard(384,y-133,id),
  rock(586,y-44,153),gate(667,y-44,id,207),rock(869,y,411),
  thorn(986,y,97),seal(785,y-178)])),
 lap(2,race('Furnace Run',23,1,(y,id)=>[
  rock(0,y,345),timer(164,y,id,2.9),thorn(229,y,71),
  rock(508,y-64,268),gate(654,y-64,id,191),rock(924,y,356),saw(995,y-36,69),seal(440,y-93)])),
 lap(2,race('Comet Vault',22,3,(y,id)=>[
  rock(0,y,212),rock(437,y-96,246),lever(567,y-96,id),
  rock(846,y,434),gate(905,y,id,248),beam(1020,y,263),thorn(1107,y,50),seal(346,y-145)])),
 lap(3,race('Eclipse Grand Prix',31,3,(y,id)=>[
  rock(0,y,225),rock(377,y-135,155),shard(448,y-163,id),
  rock(705,y-80,146),gate(771,y-80,id,176),rock(1037,y,243),beam(1110,y,254),seal(619,y-180)]))
]

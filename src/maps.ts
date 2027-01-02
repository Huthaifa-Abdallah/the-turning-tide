import {OUTFITS} from './cast.ts'
import {item,room,rock,lava,rain,lever,thorn,gate,seal,cart,plate,lift,crab,swap,mirror,timer,spring,saw,beam,shard,wind,type Point,type Obj,type Level,type Puzzle,type Arena} from './levels/builders.ts'
import {campaign} from './levels/campaign.ts'
import {originalRaces,additionalRaces} from './levels/races.ts'
import {expeditions} from './levels/expeditions.ts'
import {arenas} from './levels/arenas.ts'
import {belfry} from './levels/belfry.ts'
export {campaign,belfry}
export type {Point,Obj,Level,Puzzle,Arena,Kind} from './levels/builders.ts'
export {W,H} from './levels/builders.ts'

export const zones=['Sunken Gardens','Brass Foundry','Moonspire','The Rift','Speed trials','The Archives','Eclipse arena']
export const tools=['Boots','Gale sash','Sky greaves','Prism ward']
// A courier's number is their place on the side + 4 × outfit, see cast.ts.
export const heroNames=[['Cinder','Vulcan','Sol','Pyra'],['Ripple','Marina','Glacier','Koi']]
export const heroName=(side:number,skin:number)=>heroNames[side][skin%4]
export type Profile={name:string,skin:number}
export function profile(i:number,v?:Partial<Profile>):Profile{
 const n=v?.skin??-1,skin=Number.isInteger(n)&&n>=0&&n<4*OUTFITS?n:0
 const name=typeof v?.name==='string'?Array.from(v.name.replace(/[^\p{L}\p{N}\p{M}_ -]/gu,'').trim()).slice(0,12).join(''):''
 return {skin,name:name||heroName(i,skin)}
}
// Keep this order stable because saves and network messages use numeric map IDs.
export const maps=[...campaign,...originalRaces,...additionalRaces,...expeditions,...arenas,belfry]
// Four shared lanterns. A mirror toggles the subset etched into its housing.
export const constellation:Record<number,number>={6:10,7:2,9:4,11:9}

export const tier=(level:number,time:number)=>time<=maps[level].par*60?'Diamond':time<=maps[level].par*96?'Gold':'Iron'
export const clock=(t:number)=>Math.floor(t/3600)+':'+String(Math.floor(t/60)%60).padStart(2,'0')+'.'+Math.floor(t%60/6)


export const puzzleTitle:Record<Puzzle,string>={
 sum:'2A + B = 13     •     A + B = 8',product:'A × B = 24     •     A − B = 2',
 balance:'3A − B = 13     •     A + B = 11',
 violet:'Mix light   /   Magenta',cyan:'Mix light   /   Cyan',yellow:'Mix light   /   Yellow',
 sync:'Charge both drums together'
}
export const pigments=['Red','Green','Blue']
export const pigmentInk=['#ff6f7b','#70ff9a','#64afff']
export const isMix=(p:Puzzle)=>p==='violet'||p==='yellow'||p==='cyan'
export function matches(p:Puzzle,a:number,b:number){
 switch(p){
  case 'sum':return 2*a+b===13&&a+b===8
  case 'balance':return 3*a-b===13&&a+b===11
  case 'product':return a*b===24&&a-b===2
  case 'sync':return true
  default:return ((1<<a)|(1<<b))===({violet:5,cyan:6,yellow:3})[p]
 }
}
export const targets={duel:5,crown:900,rush:7}
export const pickups:Point[]=[[640,330],[248,471],[1032,471],[1152,616],[225,187],[1055,187],[128,616],[640,615]]
export type Mode='coop'|'race'|'arena'
export const modeOf=(n:number):Mode=>maps[n].arena?'arena':maps[n].race?'race':'coop'
export const groups:Record<Mode,number[]>={coop:[],race:[],arena:[]}
maps.forEach((m,i)=>groups[modeOf(i)].push(i))
export const nextMap=(n:number)=>{const group=groups[modeOf(n)];return group[(group.indexOf(n)+1)%group.length]}
export function scene(s:{level:number,part:number}){
 const m=maps[s.level]
 return m.legs?.[s.part]||m
}


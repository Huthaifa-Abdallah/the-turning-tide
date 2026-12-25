import {item,room,rock,lava,rain,lever,thorn,gate,seal,cart,plate,lift,crab,swap,mirror,timer,spring,saw,beam,shard,wind,type Point,type Obj,type Level,type Puzzle,type Arena} from './builders.ts'

const cover=(x:number,y:number,h:number)=>item('cover',x,y,0,'',h)
function arena(name:string,format:Arena,...items:Obj[]):Level{
 return {...room(name,6,0,[[116,654],[1164,654]],[],'',rock(0,654,1280),...items),gear:3,arena:format}
}
export const arenas=[
 arena('Solaris • Laser Duel','duel',rock(224,509,207),rock(849,509,207),rock(487,375,306),rock(88,243,246),rock(946,243,246),cover(384,509,66),cover(896,509,66)),
 arena('Crossfire • Laser Duel','duel',rock(45,496,282),rock(953,496,282),rock(377,359,210),rock(693,359,210),rock(511,201,258),cover(478,654,105),cover(802,654,105),spring(64,654),spring(1216,654)),
 arena('High Ground • Crown Control','crown',rock(166,514,266),rock(848,514,266),rock(470,373,340),rock(252,239,183),rock(845,239,183),cover(640,654,124)),
 arena('Starlight • Shard Rush','rush',rock(141,507,246),rock(893,507,246),rock(460,363,360),rock(116,223,230),rock(934,223,230),spring(60,654),spring(1220,654))]

import {item,room,rock,lava,rain,lever,thorn,gate,seal,cart,plate,lift,crab,swap,mirror,timer,spring,saw,beam,shard,wind,type Point,type Obj,type Level,type Puzzle,type Arena} from './builders.ts'

const blade=(x:number,y:number,w=98)=>item('blade',x,y,w)
const dial=(x:number,y:number,id:string)=>item('dial',x,y,0,id)
const drum=(x:number,y:number,id:string)=>item('dial',x,y,0,id)
function vault(name:string,puzzle:Puzzle,start:Point[],end:Point[],...items:Obj[]):Level{
 return {...room(name,5,0,start,end,'paired',...items),gear:3,puzzle}
}
const westEast:Point[]=[[65,646],[1215,646]]
const outwards:Point[]=[[92,183],[1188,183]]
function expedition(name:string,par:number,...legs:Level[]):Level{
 return {...legs[0],name,par,legs}
}
export const expeditions=[
 expedition('The Reckoning',49,
  vault('Twin abacus','sum',westEast,outwards,
   rock(0,646,455),rock(825,646,455),lava(145,646,185),rain(950,646,185),
   rock(395,503,186),rock(699,503,186),dial(499,503,'A'),dial(781,503,'B'),
   rock(98,354,205),rock(977,354,205),gate(236,354,'paired'),gate(1044,354,'paired'),
   rock(12,183,228),rock(1040,183,228),seal(319,411),seal(961,411)),
  vault('Hammerfall','sync',[[565,652],[716,652]],[[537,169],[743,169]],
   rock(435,652,407),rock(52,521,225),rock(1003,521,225),
   rock(161,367,311),rock(808,367,311),blade(208,367),blade(975,367),
   drum(394,367,'A'),drum(886,367,'B'),rock(466,260,348),
   rock(424,169,431),seal(232,422),seal(1044,422))),
 expedition('Spectral Divide',74,
  vault('Prism falls','violet',westEast,[[555,173],[735,173]],
   rock(0,646,278),rock(1002,646,278),rock(493,591,294),
   rock(233,442,189),rock(857,442,189),dial(297,442,'A'),dial(983,442,'B'),
   rock(15,290,163),rock(1102,290,163),rock(452,292,375),thorn(601,292,78),
   rock(438,173,404),seal(398,495),seal(882,495)),
  vault('Water clock','cyan',[[67,643],[68,335]],[[1193,432],[1194,152]],
   rock(0,643,451),cart(165,643,374,'weight'),rock(0,335,280),rock(501,335,336),
   gate(586,335,'weight',206),dial(719,335,'B'),rock(665,643,359),dial(795,643,'A'),
   blade(876,643),rock(1042,507,203),rock(1060,432,220),
   rock(943,198,143),rock(1101,152,179),seal(418,243),seal(551,547)),
  vault('Split sun','yellow',westEast,outwards,
   rock(0,646,404),rock(876,646,404),beam(214,646,270),beam(1066,646,270),
   rock(505,510,270),dial(562,510,'A'),dial(718,510,'B'),
   rock(196,353,177),rock(907,353,177),blade(248,353,72),blade(958,353,72),
   rock(0,183,222),rock(1058,183,222),seal(386,383),seal(893,383))),
 expedition('Midnight Convergence',113,
  vault('Watchmakers','product',westEast,[[562,158],[718,158]],
   rock(0,646,327),rock(953,646,327),thorn(146,646,74),thorn(1060,646,74),
   rock(411,522,189),rock(680,522,189),rock(129,368,228),rock(923,368,228),
   dial(211,368,'A'),dial(1068,368,'B'),rock(475,243,330),blade(591,243),
   rock(433,158,420),seal(384,401),seal(895,401)),
  vault('Storm relay','sync',[[72,648],[124,648]],[[1166,174],[1008,174]],
   rock(0,648,426),plate(343,648,'p'),rock(659,648,621),gate(779,648,'p|return',275),lever(901,648,'return'),
   blade(1000,648),rock(1088,500,191),rock(559,466,303),drum(776,466,'B'),
   rock(195,348,183),drum(263,348,'A'),rock(574,301,180),rock(950,174,330),
   seal(577,568),seal(881,281)),
  vault('Ghost light','violet',[[577,645],[703,645]],outwards,
   rock(420,645,440),blade(435,645,80),blade(763,645,80),
   rock(4,534,227),rock(1049,534,227),rock(251,379,247),rock(782,379,247),
   dial(413,379,'A'),dial(867,379,'B'),rock(30,282,175),rock(1075,282,175),
   rock(4,183,235),rock(1041,183,235),saw(120,248,61),saw(1099,248,61,57),seal(286,481),seal(994,481)),
  vault('Last equation','balance',westEast,[[545,156],[735,156]],
   rock(0,646,232),rock(1048,646,232),rock(505,646,270),blade(591,646),
   rock(290,500,175),rock(815,500,175),rock(0,352,238),rock(1042,352,238),
   beam(169,352,283),beam(1111,352,283),dial(69,352,'A'),dial(1211,352,'B'),
   rock(429,295,421),thorn(607,295,66),rock(469,156,342),seal(333,261),seal(947,261)))]

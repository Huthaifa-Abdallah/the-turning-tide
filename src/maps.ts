export const W=1280,H=720
export type Point=[number,number]
export type Kind='rock'|'lift'|'ember'|'rain'|'thorn'|'lever'|'plate'|'gate'|'cart'|'swap'|'mirror'|'timer'|'seal'|'crab'|'saw'|'beam'|'spring'|'shard'|'wind'|'dial'|'blade'|'cover'
export type Obj={k:Kind,x:number,y:number,w:number,id:string,h:number,phase:number}
export type Arena='duel'|'crown'|'rush'
export type Puzzle='sum'|'product'|'balance'|'violet'|'cyan'|'yellow'|'sync'
export type Level={arena?:Arena,puzzle?:Puzzle,legs?:Level[],laps?:number,name:string,zone:number,par:number,gear:number,race:boolean,start:Point[],end:Point[],items:Obj[],needs:string}
function item(k:Kind,x:number,y:number,w=0,id='',h=0,phase=0):Obj{return {k,x,y,w,id,h,phase}}
const rock=(x:number,y:number,w:number)=>item('rock',x,y,w)
const lift=(x:number,y:number,w:number,h:number,id='')=>item('lift',x,y,w,id,h)
const lava=(x:number,y:number,w:number)=>item('ember',x,y,w)
const rain=(x:number,y:number,w:number)=>item('rain',x,y,w)
const thorn=(x:number,y:number,w:number)=>item('thorn',x,y,w)
const lever=(x:number,y:number,id:string)=>item('lever',x,y,0,id)
const plate=(x:number,y:number,id:string)=>item('plate',x,y,0,id)
const gate=(x:number,y:number,id:string,h=165)=>item('gate',x,y,0,id,h)
const cart=(x:number,y:number,to:number,id:string)=>item('cart',x,y,to,id)
const swap=(x:number,y:number)=>item('swap',x,y)
const mirror=(x:number,y:number,id:string,mask=0)=>item('mirror',x,y,mask,id)
const timer=(x:number,y:number,id:string,seconds:number)=>item('timer',x,y,0,id,seconds*60)
const seal=(x:number,y:number)=>item('seal',x,y)
const crab=(x:number,y:number,w:number,phase=0)=>item('crab',x,y,w,'',0,phase)
const saw=(x:number,y:number,w:number,phase=0)=>item('saw',x,y,w,'',0,phase)
const beam=(x:number,y:number,h=240)=>item('beam',x,y,0,'',h)
const spring=(x:number,y:number)=>item('spring',x,y)
const shard=(x:number,y:number,id:string)=>item('shard',x,y,0,id)
const wind=(x:number,y:number,w:number,force:number)=>item('wind',x,y,w,'',force)
const room=(name:string,zone:number,par:number,start:Point[],end:Point[],needs:string,...items:Obj[]):Level=>({name,zone,par,gear:zone,race:false,start,end,needs,items})
export const zones=['Sunken Gardens','Brass Foundry','Moonspire','The Rift','Speed trials','The Archives','Eclipse arena']
export const tools=['Boots','Gale sash','Sky greaves','Prism ward']
export const heroNames=[['Cinder','Vulcan','Sol'],['Ripple','Marina','Glacier']]
export type Profile={name:string,skin:number}
export function profile(i:number,v?:Partial<Profile>):Profile{
 const skin=[0,1,2].includes(v?.skin??-1)?v!.skin!:0
 const name=typeof v?.name==='string'?Array.from(v.name.replace(/[^\p{L}\p{N}_ -]/gu,'').trim()).slice(0,12).join(''):''
 return {skin,name:name||heroNames[i][skin]}
}
export const campaign=[
 room('First Light',0,16,[[62,643],[1216,643]],[[1160,202],[119,202]],'a+b',
  rock(0,643,426),rock(854,643,426),lava(130,643,189),rain(961,643,189),
  lever(358,643,'a'),lever(922,643,'b'),
  rock(428,572,130),rock(719,572,133),rock(560,501,160),
  rock(348,432,146),rock(785,432,144),gate(403,432,'b',112),gate(875,432,'a',112),
  rock(150,358,146),rock(985,358,146),rock(36,282,114),rock(1130,282,114),
  rock(42,202,248),rock(990,202,248),thorn(198,358,40),thorn(1040,358,40),
  seal(312,292),seal(968,292)),
 room('Counterweight',0,29,[[60,642],[1195,642]],[[1014,194],[1174,194]],'b+a',
  rock(0,642,552),rock(725,642,555),cart(155,642,365,'a'),thorn(426,642,72),
  rain(889,642,179),plate(798,642,'p'),lift(550,642,132,240,'p|b'),
  rock(680,402,583),gate(787,402,'a'),lever(875,402,'b'),crab(977,402,45),
  rock(1122,332,145),rock(964,264,119),rock(930,194,343),seal(461,551),seal(1051,312)),
 room('Borrowed Weather',0,21,[[65,635],[1205,635]],[[1199,206],[79,206]],'swap+x+y',
  rock(0,635,423),rock(857,635,423),lava(138,635,210),rain(932,635,208),
  rain(188,418,37),lava(1058,418,37),rock(477,562,125),rock(678,562,125),rock(362,489,556),swap(468,489),swap(812,489),
  rock(185,418,161),rock(935,418,161),thorn(238,418,48),thorn(995,418,48),
  rock(14,348,150),rock(1117,348,150),mirror(85,348,'x'),mirror(1193,348,'y'),
  rock(197,277,140),rock(943,277,140),rock(5,206,344),rock(931,206,344),
  gate(175,206,'y'),gate(1105,206,'x'),seal(272,339),seal(1012,339)),
 room('Freight',1,22,[[65,643],[67,330]],[[1178,412],[1178,125]],'w+v',
  rock(0,643,431),cart(151,643,335,'w'),
  rock(651,643,248),gate(805,643,'v',190),spring(892,643),
  rock(931,475,122),rock(1088,412,192),saw(837,602,32),seal(550,588),
  rock(0,330,247),rock(464,330,329),gate(551,330,'w'),mirror(714,330,'v'),
  lift(796,330,130,135,'v'),rock(921,195,152),rock(1080,125,200),seal(349,279)),
 room('Undertow',1,23,[[67,644],[1208,644]],[[1185,190],[93,190]],'swap+l+r',
  rock(0,644,250),rock(1030,644,250),rock(462,644,355),swap(516,644),swap(768,644),
  spring(646,644),rock(552,475,178),rock(225,408,162),rock(891,408,162),
  rain(225,408,160),lava(891,408,162),lever(274,408,'l'),lever(1002,408,'r'),rock(41,338,122),rock(1117,338,122),
  rock(176,263,129),rock(976,263,129),rock(24,190,400),rock(856,190,400),
  gate(142,190,'r'),gate(1138,190,'l'),seal(384,378),seal(898,378),crab(205,190,115),crab(963,190,105,53)),
 room('Twin Locks',1,33,[[55,640],[125,640]],[[88,183],[245,183]],'b+c',
  rock(0,640,481),plate(396,640,'a'),thorn(198,640,81),rock(694,640,582),
  gate(805,640,'a|b'),lever(884,640,'b'),saw(965,602,110),lift(1136,640,133,242,'b'),
  rock(775,398,358),cart(1065,398,881,'c'),rock(370,398,189),gate(466,398,'c'),
  spring(394,398),rock(178,240,187),rock(22,183,271),seal(586,575),seal(665,331)),
 room('A Bent Ray',2,20,[[70,643],[1210,643]],[[1220,172],[72,172]],'aligned',
  rock(0,643,510),rock(765,643,515),lava(130,643,191),rain(960,643,196),
  rock(382,497,173),rock(725,497,173),mirror(463,497,'x',3),mirror(817,497,'y',6),mirror(641,351,'z',9),
  rock(568,351,144),rock(55,312,225),rock(1000,312,225),
  rock(15,172,273),rock(993,172,273),gate(172,172,'aligned',160),gate(1108,172,'aligned',160),
  seal(354,268),seal(926,268),saw(100,267,95),saw(1050,267,95,56)),
 room('Split Gallery',2,23,[[58,645],[1222,645]],[[1190,180],[93,180]],'swap+aligned',
  rock(0,645,222),rock(1058,645,222),rock(521,645,238),swap(566,645),swap(713,645),
  rock(311,501,137),rock(833,501,137),rock(35,357,247),rock(998,357,247),
  mirror(98,357,'left',9),mirror(1188,357,'right',3),mirror(416,501,'m',7),mirror(871,501,'n',12),crab(153,357,85),crab(1030,357,92),
  rain(35,357,247),lava(998,357,247),rock(473,315,330),thorn(612,315,55),rock(70,180,290),rock(920,180,290),
  seal(428,218),seal(845,218),gate(193,180,'aligned'),gate(1086,180,'aligned')),
 room('Clocktower',2,34,[[60,644],[124,644]],[[1211,155],[1058,155]],'c+d',
  rock(0,644,355),timer(294,644,'a',2.6),rock(600,644,665),gate(715,644,'a|c',225),
  lever(843,644,'c'),thorn(911,644,101),rock(1049,500,205),rock(496,485,276),
  saw(562,444,129),rock(50,439,208),mirror(119,439,'d'),rock(275,299,158),
  rock(681,299,150),rock(944,155,336),gate(1020,155,'d'),seal(938,538),seal(572,238)),
 room('Afterglow',3,24,[[64,640],[1216,640]],[[94,169],[1180,169]],'aligned',
  rock(0,640,512),rock(768,640,512),beam(258,640,257),beam(1022,640,257),
  rock(506,499,266),rock(169,349,163),rock(949,349,163),
  mirror(250,349,'l',7),mirror(1033,349,'r',10),mirror(544,499,'mid',6),mirror(720,499,'mid2',12),mirror(641,288,'high',5),rock(483,288,318),
  rock(0,169,214),rock(1066,169,214),seal(419,278),seal(860,278),
  beam(169,169,153),beam(1111,169,153)),
 room('Blind Corner',3,37,[[64,640],[127,640]],[[1106,161],[1215,161]],'a+c',
  rock(0,640,489),cart(166,640,389,'a'),rock(767,640,507),gate(875,640,'a',221),beam(990,640,216),
  rock(1060,493,191),rock(478,484,297),rock(54,455,157),shard(115,399,'c'),
  rock(292,312,142),rock(688,307,141),rock(933,161,347),
  wind(469,310,200,-0.14),saw(517,443,165),seal(917,400),seal(546,235),beam(1045,161,152)),
 room('The Lens',3,34,[[60,644],[1220,644]],[[560,138],[720,138]],'swap+aligned+key',
  rock(0,644,219),rock(1061,644,219),rock(505,644,270),swap(557,644),swap(724,644),
  rock(305,501,145),rock(831,501,145),rock(18,360,235),rock(1026,360,235),
  beam(172,360,258),beam(1107,360,258),mirror(78,360,'a',14),mirror(1197,360,'b',11),mirror(378,501,'near',3),mirror(874,501,'far',7),
  rain(18,360,235),lava(1026,360,235),rock(487,300,306),gate(574,300,'aligned',160),gate(710,300,'aligned',160),shard(641,249,'key'),
  rock(512,138,256),seal(373,220),seal(906,220),saw(622,102,35))
]
function race(name:string,par:number,gear:number,track:(y:number,id:string)=>Obj[]):Level{
 return {name,zone:4,par,gear,race:true,start:[[56,304],[56,648]],end:[[1210,304],[1210,648]],needs:'',items:[...track(304,'u'),...track(648,'v')]}
}
export const maps=[...campaign,
 race('Copper Sprint',7,0,(y,id)=>[rock(0,y,1280),thorn(195,y,83),lever(375,y,id),gate(574,y,id,236),crab(684,y,118),thorn(954,y,94),seal(997,y-91)]),
 race('Relay Rush',9,1,(y,id)=>[rock(0,y,442),cart(151,y,318,id),rock(661,y,619),gate(748,y,id,231),saw(851,y-39,113),thorn(1030,y,72),seal(548,y-66)]),
 race('Prism Circuit',7,3,(y,id)=>[rock(0,y,308),mirror(226,y,id),rock(607,y,673),gate(678,y,id,245),beam(852,y,280),thorn(1001,y,92),seal(464,y-95)])]
// Four shared lanterns. A mirror toggles the subset etched into its housing.
export const constellation:Record<number,number>={6:10,7:2,9:4,11:9}

export const tier=(level:number,time:number)=>time<=maps[level].par*60?'Diamond':time<=maps[level].par*96?'Gold':'Iron'
export const clock=(t:number)=>Math.floor(t/3600)+':'+String(Math.floor(t/60)%60).padStart(2,'0')+'.'+Math.floor(t%60/6)


// New courses retain the original map IDs so existing records stay attached.
const lap=(n:number,m:Level):Level=>({...m,laps:n})
maps.push(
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
)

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
maps.push(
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
   rock(429,295,421),thorn(607,295,66),rock(469,156,342),seal(333,261),seal(947,261))))
const cover=(x:number,y:number,h:number)=>item('cover',x,y,0,'',h)
function arena(name:string,format:Arena,...items:Obj[]):Level{
 return {...room(name,6,0,[[116,654],[1164,654]],[],'',rock(0,654,1280),...items),gear:3,arena:format}
}
maps.push(
 arena('Solaris • Laser Duel','duel',rock(224,509,207),rock(849,509,207),rock(487,375,306),rock(88,243,246),rock(946,243,246),cover(384,509,66),cover(896,509,66)),
 arena('Crossfire • Laser Duel','duel',rock(45,496,282),rock(953,496,282),rock(377,359,210),rock(693,359,210),rock(511,201,258),cover(478,654,105),cover(802,654,105),spring(64,654),spring(1216,654)),
 arena('High Ground • Crown Control','crown',rock(166,514,266),rock(848,514,266),rock(470,373,340),rock(252,239,183),rock(845,239,183),cover(640,654,124)),
 arena('Starlight • Shard Rush','rush',rock(141,507,246),rock(893,507,246),rock(460,363,360),rock(116,223,230),rock(934,223,230),spring(60,654),spring(1220,654)))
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


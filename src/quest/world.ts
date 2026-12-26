// Builds the fixed part of a Story stage: rock, ledges, traps, coins, fights, locks, the trader and the camp.
// A stage is written as a list of steps along the road. The same inputs always build the same stage,
// so the server and every player hold identical worlds without sending them.
export const REN=0,WISP=1,BRUTE=2,HOWL=3,BEG=4,GNASH=5,TRAITOR=6,CAPTAIN=7,KING=8,WARDEN=9,BLOOM=10,IMP=11
export const STAGES=8
export type Wave=[kind:number,count:number,paid?:number][]
export type Enc={x0:number,x1:number,gy:number,waves:Wave[],cage:number,boss:boolean}
export type World={
 w:number,
 solids:number[][],                                    // rock as [x, y, width, height]: the road, blocks, pillars, roofs
 ground:number[][],                                    // the walking surface of the road as [from, to, y], with holes where it is missing
 ledges:number[][],coins:number[][],encs:Enc[],
 // What opens a gate: 0 a fight won, 1 stones lit, 2 a lever, 3 a key, 4 every plate stood on at once, 5 every target struck
 gates:{x:number,need:number,ref:number}[],
 runes:{stones:number[][],T:number}[],levers:number[][],cages:{x:number,y:number,kind:string,hp:number}[],
 crates:number[][],spikes:number[][],jets:number[][],blades:number[][],drops:number[][],pads:number[][],gems:number[][],wells:number[][],roofs:number[][],
 movers:number[][],                                    // islands that slide: [x, y, width, travel, period, offset]
 crumbles:number[][],                                  // ledges that fall away under you: [x, y, width]
 keys:number[][],plates:number[][],                    // plates as [x, y, gate]
 targets:number[][],                                   // dart boards that slide up and down: [x, y, travel, period, offset, gate]
 ropes:number[][],                                     // a post to throw a rope from and the bridge it makes: [post x, post y, from, to, y]
 posts:number[][],                                     // creatures that guard a stretch of road outside any fight: [x, y, kind]
 bats:number[][],                                      // cave bats that sweep back and forth: [x, y, travel, period, offset]
 path:number[][],                                      // the intended way through the hard parts, for tests: [x, y, kind, ref, who]
 chase:boolean,tideEnd:number,cave:boolean,
 shop:number,shopY:number,says:number[][],exit:number,exitY:number,spawn:number[]
}
// Sizes shared with the rules and the painter.
export const CRATE=[64,150],JET=[150,55],DEPTH=290
export const moverX=(m:number[],t:number)=>m[0]+m[3]*(.5-.5*Math.cos((t+m[5])/m[4]*6.283))
export const targetY=(d:number[],t:number)=>d[1]+d[2]*Math.sin((t+d[4])/d[3]*6.283)
export const batX=(b:number[],t:number)=>b[0]+b[2]*Math.sin((t+b[4])/b[3]*6.283)
const cache=new Map<string,World>()
export function build(lv:number,n:number,tr:number):World{
 const key=lv+':'+n+':'+(tr<0?0:1),hit=cache.get(key)
 if(hit)return hit
 const w:World={w:0,solids:[],ground:[],ledges:[],coins:[],encs:[],gates:[],runes:[],levers:[],cages:[],crates:[],spikes:[],jets:[],blades:[],drops:[],pads:[],gems:[],wells:[],roofs:[],
  movers:[],crumbles:[],keys:[],plates:[],targets:[],ropes:[],posts:[],bats:[],path:[],chase:false,tideEnd:0,cave:false,shop:-1,shopY:0,says:[],exit:0,exitY:0,spawn:[140,600]}
 let x=0,g=600,said=0
 const big=(k:number)=>k===TRAITOR||k===CAPTAIN||k===KING
 // More players bring more foes. A solo player meets the written numbers. The third value is how many of them carry coins.
 const scale=(waves:Wave[])=>waves.map(v=>v.map(([k,c])=>[k,big(k)?c:c+Math.floor(c*(n-1)*.34),c] as [number,number,number]))
 const wp=(px:number,py:number,kind=0,ref=0,who=-1)=>w.path.push([px,py,kind,ref,who])
 const arc=(cx:number,y:number,gold:number)=>{for(let j=0;j<gold;j++)w.coins.push([cx+(j-(gold-1)/2)*44,y-34-Math.round(Math.sin((j+.5)/gold*Math.PI)*46)])}
 const road=(len:number,gold=0)=>{w.solids.push([x,g,len,900]);w.ground.push([x,x+len,g]);arc(x+len/2,g,gold);x+=len}
 const gap=(wide=118)=>{x+=wide}
 // A wall to scale on small ledges that zigzag up its face. A hard one has ledges that fall away.
 const cliff=(h:number,hard=false)=>{
  for(let k=1;k<h;k++){
   const lx=x-110-((h-1-k)%2)*118,ly=g-k*100
   if(hard&&k%2===0)w.crumbles.push([lx,ly,84]);else w.ledges.push([lx,ly,84])
   w.coins.push([lx+42,ly-40]);wp(lx+42,ly)
  }
  g-=h*100;wp(x+50,g);road(170)
 }
 const drop=(h:number)=>{g+=h*100;road(170)}
 // Broken ruins: columns of stone blocks, one or two high, to climb over.
 const blocks=(heights:number[])=>{
  const x0=x;road(heights.length*62+150)
  heights.forEach((h,k)=>{if(h){w.solids.push([x0+75+k*62,g-58*h,62,58*h]);if(h>1)w.coins.push([x0+106+k*62,g-58*h-40])}})
 }
 // Traps. Each lays its own stretch of road.
 const spikes=()=>{const x0=x;road(540);for(const a of [150,340]){w.spikes.push([x0+a,g,88]);arc(x0+a+44,g-66,2)}}
 const jets=()=>{const x0=x;road(580,2);[150,290,430].forEach((a,k)=>w.jets.push([x0+a,g,k*50]))}
 const blades=()=>{const x0=x;road(580);[180,400].forEach((a,k)=>{w.blades.push([x0+a,g-258,176,k*53]);w.coins.push([x0+a+110,g-40])})}
 const barricade=()=>{const x0=x;road(380,2);w.crates.push([x0+230,g,5+2*n])}
 // A pit crossed on ledges that fall away a moment after you land. Keep moving.
 const crumbleRun=(k:number)=>{
  wp(x-28,g)
  for(let j=0;j<k;j++){const lx=x+66+j*150,ly=g-(j%2?46:4);w.crumbles.push([lx,ly,88]);w.coins.push([lx+44,ly-44]);wp(lx+44,ly)}
  x+=k*150+70;wp(x+44,g)
 }
 // A pit crossed on islands that slide from side to side. Time each jump.
 const islands=(k:number)=>{
  wp(x-28,g)
  for(let j=0;j<k;j++){w.movers.push([x+60+j*230,g-8-(j%2)*42,100,112,190+j*26,j*70]);wp(0,0,3,w.movers.length-1)}
  x+=k*230+96;wp(x+44,g)
 }
 // A gap too wide to jump. Climb to the post and throw a rope across to make a bridge.
 const rope=()=>{
  const x0=x;road(220)
  w.ledges.push([x0+50,g-100,96]);w.ropes.push([x0+98,g-100,x0+220,x0+540,g]);w.coins.push([x0+98,g-150])
  wp(x0+98,g-100,1,w.ropes.length-1);x+=320;wp(x+44,g)
 }
 // The key is at the top of a hard climb: a ledge that falls, an island that slides and a blade to pass. The door waits beyond.
 const tower=()=>{
  const x0=x;road(820,2)
  let top=[0,0]
  for(let k=1;k<=5;k++){
   const lx=x0+170+(k%2?0:150),ly=g-k*100
   if(k===2)w.crumbles.push([lx,ly,84])
   else if(k===4){w.movers.push([lx-20,ly,96,96,230,0]);wp(0,0,3,w.movers.length-1);top=[lx,ly];continue}
   else w.ledges.push([lx,ly,k===5?130:84])
   w.coins.push([lx+42,ly-40]);wp(lx+42,ly);top=[lx,ly]
  }
  w.blades.push([x0+245,g-560,150,20])
  w.keys.push([top[0]+96,top[1]-34]);wp(top[0]+96,top[1])
  wp(x-90,g);w.gates.push({x:x-46,need:3,ref:w.keys.length-1})
 }
 // One plate for each player, up to three, each on its own pillar. The door opens when every plate is stood on at the same moment.
 const plates=()=>{
  const count=Math.min(n,3),x0=x,id=w.gates.length
  road(280+count*320)
  for(let k=0;k<count;k++){
   const bx=x0+210+k*320
   w.ledges.push([bx-70,g-100,84]);w.solids.push([bx+40,g-200,96,200]);w.plates.push([bx+88,g-200,id]);w.coins.push([bx-28,g-140])
   wp(bx-28,g-100);wp(bx+88,g-200,2,id,k)
  }
  wp(x-90,g);w.gates.push({x:x-46,need:4,ref:id})
 }
 // Dart boards that slide up and down. Strike every one to open the door.
 const darts=(k:number)=>{
  const x0=x,id=w.gates.length
  road(300+k*150)
  for(let j=0;j<k;j++)w.targets.push([x0+220+j*150,g-150-(j%2)*50,62,150+j*34,j*45,id])
  w.gates.push({x:x-46,need:5,ref:id})
 }
 // Creatures that hold a stretch of road. They wake when you come near and do not lock you in.
 const guard=(kind:number,count:number,len=520)=>{for(let j=0;j<count;j++)w.posts.push([x+len*(j+1)/(count+1),g,kind]);road(len,2)}
 // A well in the road drops into a side cave with coins, a heart and a trap. A spring at the far end throws you back out.
 const sidecave=()=>{
  const x0=x,len=980,floor=g+DEPTH
  for(const [a,b] of [[0,150],[258,len-220],[len-112,len]]){w.solids.push([x0+a,g,b-a,96]);w.ground.push([x0+a,x0+b,g])}
  w.solids.push([x0,floor,len,900]);w.wells.push([x0+204,g]);w.roofs.push([x0,x0+len,g+96])
  for(let j=0;j<7;j++)w.coins.push([x0+300+j*56,floor-40])
  w.gems.push([x0+520,floor-70]);w.spikes.push([x0+330,floor,80]);w.jets.push([x0+640,floor,30]);w.pads.push([x0+len-166,floor])
  w.coins.push([x0+len-166,floor-150],[x0+len-166,floor-230])
  x+=len
 }
 // A stretch of real cave: a low roof, bats that sweep across and stones that fall.
 const cavern=(len:number)=>{
  const x0=x;w.solids.push([x0,g-1170,len,900]);w.roofs.push([x0,x0+len,g-270]);road(len,3)
  for(let a=220,k=0;a<len-160;a+=250,k++){
   if(k%2)w.drops.push([x0+a,g-270]);else w.bats.push([x0+a,g-70-(k%4)*22,150,170+k*14,k*50])
  }
 }
 const gate=(need:number,ref:number)=>w.gates.push({x:x-46,need,ref})
 const fight=(waves:Wave[],len=980,cage=-1,boss=false)=>{
  const x0=x;road(len)
  w.encs.push({x0,x1:x-46,gy:g,waves:scale(waves),cage,boss});gate(0,w.encs.length-1)
 }
 const cage=(kind:string,waves:Wave[])=>{
  w.cages.push({x:x+560,y:g,kind,hp:10+4*n});fight(waves,1080,w.cages.length-1)
 }
 const runes=(k:number)=>{
  const x0=x,count=k+(n>3?1:0),stones:number[][]=[]
  road(300+count*170)
  for(let j=0;j<count;j++){
   const high=j%2===1
   if(high)w.ledges.push([x0+150+j*170,g-122,120])
   stones.push([x0+210+j*170,high?g-122:g])
  }
  // The stones stay lit for less time when more hands can reach them.
  w.runes.push({stones,T:Math.max(170,200+count*58-(n-1)*34)});gate(1,w.runes.length-1)
 }
 const lever=()=>{
  const x0=x;road(740,2)
  w.ledges.push([x0+150,g-104,140]);w.crumbles.push([x0+340,g-206,96]);w.ledges.push([x0+470,g-300,120])
  w.coins.push([x0+220,g-146],[x0+388,g-250],[x0+530,g-344])
  w.levers.push([x0+540,g-300]);wp(x0+220,g-104);wp(x0+388,g-206);wp(x0+540,g-300,1,w.levers.length-1)
  wp(x-90,g);gate(2,w.levers.length-1)
 }
 const shop=()=>{w.shop=x+290;w.shopY=g;w.says.push([x+60,said++]);road(600)}
 const say=()=>w.says.push([x+40,said++])
 const end=()=>{road(700,3);w.exit=x-330;w.exitY=g}
 const boss=tr<0?CAPTAIN:TRAITOR
 // Eight stages. Each opens with road to cross before the first Ren shows itself, and each is built around a different trial.
 const stage:(()=>void)[]=[
  // 1 The Quiet Road: ruins, spikes, a barricade, a first cliff and ledges that fall.
  ()=>{road(560,4);blocks([1,2,0,1]);spikes();barricade();cliff(2);say();fight([[[REN,2]],[[REN,2],[WISP,2]]]);crumbleRun(3);guard(BLOOM,1);shop();fight([[[REN,3],[WISP,3]]]);end()},
  // 2 Lantern Woods: sliding islands and the key at the top of the tower.
  ()=>{road(420,3);islands(2);guard(BLOOM,2);blocks([2,1,2]);say();tower();fight([[[WISP,5]],[[REN,3],[WISP,2]],[[REN,2],[BLOOM,1]]]);sidecave();shop();cliff(3,true);fight([[[REN,3],[HOWL,1]]]);end()},
  // 3 The Weeping Mill: a plate for each player, then the old man in the cage.
  ()=>{road(420,3);jets();cliff(2);plates();say();fight([[[HOWL,2],[REN,2]],[[BLOOM,1],[WISP,4]]]);crumbleRun(4);road(200);blades();shop();cage('tobin',[[[REN,3],[WISP,3]],[[HOWL,2],[REN,3]]]);end()},
  // 4 Brass Foothills: dart boards, Gnashers and brutes.
  ()=>{road(420,3);guard(GNASH,1);blocks([1,2,2,0,2,1]);darts(3);say();fight([[[BRUTE,1],[GNASH,1]],[[REN,3],[BLOOM,1]]]);cliff(3);jets();islands(3);road(180);shop();fight([[[BRUTE,1],[REN,3]],[[GNASH,2],[WISP,4]]]);end()},
  // 5 The Broken Bridge: ropes to throw, islands, a lever up a falling climb, and Beggles after your coins.
  ()=>{road(380,2);rope();guard(BEG,2);islands(3);road(200);say();fight([[[BEG,3],[REN,3]],[[GNASH,1],[HOWL,2]]]);crumbleRun(5);road(160);blades();rope();lever();shop();fight([[[WARDEN,1],[HOWL,2]],[[BEG,3],[WARDEN,1]]]);end()},
  // 6 The Deep Cave: the one stage under the mountain. Bats, falling stones, Cinder imps, crystals to light, and a friend who turns.
  ()=>{w.cave=true;road(360,2);drop(3);cavern(1300);guard(IMP,2,560);runes(3);cavern(1000);say();fight([[[IMP,2],[GNASH,1]],[[WARDEN,1],[IMP,2]]]);shop();fight([[[boss,1]]],1240,-1,true);road(320,3);cliff(3);end()},
  // 7 The Long Run: the Hollow Tide is behind you from the first step. Do not stop.
  ()=>{w.chase=true;road(760,4);blocks([1,2,1]);spikes();crumbleRun(3);road(300,2);barricade();guard(REN,2);cliff(2);jets();islands(2);road(300,2);guard(WISP,3);blocks([2,2,1,2]);blades();barricade();cliff(3);guard(GNASH,1);crumbleRun(4);road(300,2);blocks([1,2,2,1]);jets();cliff(2);guard(BLOOM,2);islands(2);road(460,4);w.tideEnd=x-200;say();shop();end()},
  // 8 The Crown of Hollowhorn: one last hard climb, then Morrath.
  ()=>{road(520,4);shop();cliff(3,true);blades();guard(WARDEN,1);darts(3);fight([[[KING,1]]],1300,-1,true);end()}
 ]
 stage[lv]()
 w.w=x
 cache.set(key,w)
 return w
}
// The height of the road at x, or a hole.
export function floor(w:World,x:number){
 for(const g of w.ground)if(x>=g[0]&&x<g[1])return g[2]
 return 9999
}
// The first rock at or below a point: where something dropped there comes to rest.
export function under(w:World,x:number,y:number){
 let best=9999
 for(const [rx,ry,rw] of w.solids)if(x>=rx&&x<rx+rw&&ry>=y-2&&ry<best)best=ry
 return best
}

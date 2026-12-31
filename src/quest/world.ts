// Builds the fixed part of a Story stage: rock, ledges, traps, coins, fights, locks, the trader and the camp.
// A stage is a road up the mountain, written as a list of steps. The road can turn back on itself and climb to a
// higher shelf, so a stage is one or more legs stacked above each other. Each leg runs one way, right or left.
// The same inputs always build the same stage, so the server and every player hold identical worlds without sending them.
export const REN=0,WISP=1,BRUTE=2,HOWL=3,BEG=4,GNASH=5,TRAITOR=6,CAPTAIN=7,KING=8,WARDEN=9,BLOOM=10,IMP=11,WORM=12
export const STAGES=8
export type Wave=[kind:number,count:number,paid?:number][]
// x0 and x1 are the two ends of the ground the fight is locked to, left then right. top is how high its walls reach.
// u0 is how far along the road it starts. A horde sends its next wave before the last one is quite beaten.
export type Enc={x0:number,x1:number,gy:number,top:number,u0:number,dir:number,waves:Wave[],cage:number,boss:boolean,horde:boolean}
// One leg of the road: where it starts, which way it runs, how long it is, and how far along the whole road it begins.
// A point belongs to the highest leg whose shelf it stands on or above: y no lower than low, x between a and b.
export type Leg={x0:number,dir:number,len:number,low:number,a:number,b:number,u:number}
export type World={
 x0:number,w:number,len:number,legs:Leg[],
 // Rock as [x, y, width, height, leg, kind, part]: the road, blocks, pillars, walls, roofs. kind 1 is cut stone, 2 bare ground with nothing growing.
 // part is 0 for the road itself, 1 for the high way of a fork, 2 for rock that is no road at all and 3 for the floor of a side cave.
 solids:number[][],
 faces:number[][],                                     // the mountain's face behind a raised shelf, for the painter: [x, y, width]
 ledges:number[][],coins:number[][],encs:Enc[],
 // What opens a gate: 0 a fight won, 1 stones lit, 2 a lever, 3 a key, 4 every plate stood on at once, 5 every target struck
 gates:{x:number,y0:number,y1:number,u:number,need:number,ref:number}[],
 runes:{stones:number[][],T:number}[],levers:number[][],cages:{x:number,y:number,kind:string,hp:number}[],
 crates:number[][],spikes:number[][],jets:number[][],blades:number[][],drops:number[][],gems:number[][],wells:number[][],roofs:number[][],
 pads:number[][],                                      // springs and trampolines: [x, y, how hard it throws]
 darks:number[][],                                     // places the daylight does not reach: [left, right, top, bottom, how dark]
 movers:number[][],                                    // islands that slide or lift: [x, y, width, travel, period, offset, rise]
 crumbles:number[][],                                  // ledges that fall away under you: [x, y, width]
 keys:number[][],plates:number[][],                    // plates as [x, y, gate, heavy]: a heavy one only answers to a stone pushed onto it
 targets:number[][],                                   // dart boards that slide up and down: [x, y, travel, period, offset, gate]
 ropes:number[][],                                     // a post to throw a rope from and the bridge it makes: [post x, post y, from, to, y]
 // Stones that can be pushed and pulled along the ground: [left edge, ground, width, height, as far left as it goes, as far right]
 blocks:number[][],
 posts:number[][],                                     // creatures that hold a stretch of road outside any fight: [x, y, kind, how near you come before they wake, the place you come near]
 bats:number[][],                                      // cave bats that sweep back and forth: [x, y, travel, period, offset]
 path:number[][],                                      // the intended way through the hard parts, for tests: [x, y, kind, ref, who]
 chase:boolean,tideEnd:number,cave:boolean,
 shop:number,shopY:number,says:number[][],exit:number,exitY:number,exitU:number,spawn:number[]
}
// Sizes shared with the rules and the painter. T is how thick a raised shelf is.
export const CRATE=[64,150],JET=[150,55],DEPTH=290,T=70
// How high the roof of a tunnel is, and the size of a stone that can be pushed.
export const ROOF=270,STONE=[92,104]
const swing=(m:number[],t:number)=>.5-.5*Math.cos((t+m[5])/m[4]*6.283)
export const moverX=(m:number[],t:number)=>m[0]+m[3]*swing(m,t)
export const moverY=(m:number[],t:number)=>m[1]-(m[6]||0)*swing(m,t)
export const targetY=(d:number[],t:number)=>d[1]+d[2]*Math.sin((t+d[4])/d[3]*6.283)
export const batX=(b:number[],t:number)=>b[0]+b[2]*Math.sin((t+b[4])/b[3]*6.283)
const cache=new Map<string,World>()
export function build(lv:number,n:number,tr:number):World{
 const key=lv+':'+n+':'+(tr<0?0:1),hit=cache.get(key)
 if(hit)return hit
 const w:World={x0:0,w:0,len:0,legs:[{x0:0,dir:1,len:0,low:1e9,a:0,b:0,u:0}],solids:[],faces:[],ledges:[],coins:[],encs:[],gates:[],runes:[],levers:[],cages:[],crates:[],spikes:[],jets:[],blades:[],drops:[],pads:[],darks:[],gems:[],wells:[],roofs:[],
  movers:[],crumbles:[],keys:[],plates:[],targets:[],ropes:[],blocks:[],posts:[],bats:[],path:[],chase:false,tideEnd:0,cave:false,shop:-1,shopY:0,says:[],exit:0,exitY:0,exitU:0,spawn:[140,600]}
 // The pen: where the road has got to, how high, which way it runs and which leg it is on. base is the height the leg began at.
 // shelf is set while a high road is being laid over a low one, bare while the road runs under rock, where nothing grows.
 let x=0,g=600,d=1,leg=0,base=600,said=0,shelf=0,bare=0
 const big=(k:number)=>k===TRAITOR||k===CAPTAIN||k===KING
 // More players bring more foes. A solo player meets the written numbers. The third value is how many of them carry coins.
 const scale=(waves:Wave[])=>waves.map(v=>v.map(([k,c])=>[k,big(k)?c:c+Math.floor(c*(n-1)*.34),c] as [number,number,number]))
 const U=(px=x)=>w.legs[leg].u+Math.abs(px-w.legs[leg].x0)
 // Places along the way the road runs: pt is a point so far past a start, at is the left edge of something that wide.
 const pt=(s:number,o:number)=>s+d*o
 const at=(s:number,o:number,wd:number)=>d>0?s+o:s-o-wd
 const wp=(px:number,py:number,kind=0,ref=0,who=-1)=>w.path.push([px,py,kind,ref,who])
 const arc=(cx:number,y:number,gold:number)=>{for(let j=0;j<gold;j++)w.coins.push([cx+(j-(gold-1)/2)*44,y-34-Math.round(Math.sin((j+.5)/gold*Math.PI)*46)])}
 // Ground on the first leg is the mountain itself. Higher legs are shelves, as thick as they have risen since the leg began.
 const thick=()=>shelf||(leg?Math.max(T,base+T-g):900)
 const road=(len:number,gold=0)=>{
  const l=at(x,0,len)
  w.solids.push([l,g,len,thick(),leg,bare,shelf?1:0]);if(leg&&!shelf)w.faces.push([l,g+thick(),len])
  arc(l+len/2,g,gold);x+=d*len
 }
 const gap=(wide=150)=>{x+=d*wide}
 // Steps cut into the slope: each is one jump high.
 const hike=(k:number,h=90,run=180)=>{for(let j=0;j<k;j++){g-=h;road(run,1)}}
 // A bluff too high for one jump.
 const bluff=(h=170)=>{wp(pt(x,-70),g);g-=h;wp(pt(x,50),g);road(260,2)}
 // A wall to scale on small ledges that zigzag up its face, each two jumps above the last. A hard one has ledges that fall away.
 const cliff=(h:number,hard=false)=>{
  for(let k=1;k<h;k++){
   const lx=at(x,-(110+((h-1-k)%2)*118),84),ly=g-k*150
   if(hard&&k%2===0)w.crumbles.push([lx,ly,84]);else w.ledges.push([lx,ly,84])
   w.coins.push([lx+42,ly-40]);wp(lx+42,ly)
  }
  g-=h*150;wp(pt(x,50),g);road(190)
 }
 // A wall with a lift running up its face. Step on, ride, step off at the top.
 const lift=(h:number)=>{
  w.movers.push([at(x,-124,110),g-14,110,0,320,0,h-8]);wp(0,0,3,w.movers.length-1)
  w.coins.push([pt(x,-69),g-h/2],[pt(x,-69),g-h+60])
  g-=h;wp(pt(x,60),g);road(220,2)
 }
 const drop=(h:number)=>{g+=h*100;road(170)}
 // A trampoline at the foot of a cliff far too high to climb. One bounce carries a champion over the top.
 const bounce=(h:number)=>{
  const s=x;road(230)
  w.pads.push([pt(s,150),g,Math.sqrt(1.24*(h+80))])
  for(let k=1;k<4;k++)w.coins.push([pt(s,150),g-40-h*k/3.3])
  g-=h;wp(pt(x,80),g);road(260,2)
 }
 // A wall too high for two jumps, and a stone some way back from it. Push the stone to the wall and climb from its top.
 const boulder=(h=280)=>{
  const s=x,len=600,[wd,ht]=STONE;road(len,2)
  const a=at(s,60,wd),b=at(s,len-wd,wd)
  w.blocks.push([at(s,190,wd),g,wd,ht,Math.min(a,b),Math.max(a,b)])
  wp(b+wd/2,g-ht,4,w.blocks.length-1,d)
  g-=h;wp(pt(x,70),g);road(260,2)
 }
 // A door, a plate that only a stone is heavy enough for, and the stone standing against the door itself.
 // There is no room to get behind it, so it cannot be pushed: take hold and pull.
 const haul=()=>{
  const s=x,len=640,[wd,ht]=STONE,id=w.gates.length;road(len,2)
  const a=at(s,70,wd),b=at(s,len-48-wd,wd),pl=pt(s,250)
  w.plates.push([pl,g,id,1]);w.blocks.push([b,g,wd,ht,Math.min(a,b),Math.max(a,b)])
  wp(pl-wd/2,g,5,w.blocks.length-1,d)
  door(4,id)
 }
 // A stretch where loose stones hang from the roof.
 const loose=(k:number,len=560)=>{const s=x;road(len,2);for(let j=0;j<k;j++)w.drops.push([pt(s,len*(j+1)/(k+1)),g-ROOF])}
 // A tunnel through the hill. The rock closes over the road and the daylight stays outside: whatever is written inside is met in the dark.
 // over is how far above the road the next shelf of the mountain lies. Everything between is solid.
 const tunnel=(over:number,inside:()=>void)=>{
  const s=x;bare=2;inside();bare=0
  const l=Math.min(s,x),len=Math.abs(x-s)
  w.solids.push([l,g-over,len,over-ROOF,leg+1,2,2]);w.faces.push([l,g-ROOF,len]);w.roofs.push([l,l+len,g-ROOF]);w.darks.push([l,l+len,g-ROOF,g+40,.95])
 }
 // The road parts: a low way and a high way over the same ground, joined again at the far end. Each is written as its own list of steps.
 // The high way is a shelf reached by a ledge at this end and left by stepping off the other.
 const fork=(up:number,low:()=>void,high:(room:number)=>void)=>{
  const s=x,g0=g
  low()
  const e=x,room=Math.abs(e-s)-560
  if(g!==g0)throw Error('the low way of a fork must end as high as it began')
  const ll=at(s,150,96);w.ledges.push([ll,g0-140,96]);w.coins.push([ll+48,g0-180])
  x=pt(s,300);g=g0-up;shelf=46
  high(room)
  if(Math.abs(x-pt(s,300))>room+1)throw Error('the high way of a fork is '+(Math.abs(x-pt(s,300))-room)+' too long')
  shelf=0;x=e;g=g0
 }
 // A high way made of islands of turf a long jump apart, with gold on each and a heart on the middle one.
 const skyway=(room:number)=>{
  const k=Math.max(2,Math.round(room/400)),len=(room-(k-1)*165)/k
  for(let j=0;j<k;j++){road(len,j%2?2:3);if(j===k>>1)heart(len/2);if(j<k-1)gap(165)}
 }
 // A heart to find, a little above where the road has got to.
 const heart=(back=0)=>w.gems.push([pt(x,-back),g-64])
 // Broken ruins: columns of stone blocks, up to three high, to climb over.
 const blocks=(heights:number[])=>{
  const s=x;road(heights.length*62+150)
  heights.forEach((h,k)=>{if(h){const l=at(s,75+k*62,62);w.solids.push([l,g-58*h,62,58*h,leg,1]);if(h>1)w.coins.push([l+31,g-58*h-40])}})
 }
 // Traps. Each lays its own stretch of road.
 const spikes=()=>{const s=x;road(540);for(const a of [150,340]){const l=at(s,a,88);w.spikes.push([l,g,88]);arc(l+44,g-66,2)}}
 const jets=()=>{const s=x;road(580,2);[150,290,430].forEach((a,k)=>w.jets.push([pt(s,a),g,k*50]))}
 const blades=()=>{const s=x;road(580);[180,400].forEach((a,k)=>{w.blades.push([pt(s,a),g-258,176,k*53]);w.coins.push([pt(s,a+110),g-40])})}
 const barricade=()=>{const s=x;road(380,2);w.crates.push([pt(s,230),g,5+2*n])}
 // A pit crossed on ledges that fall away a moment after you land. They sit high and low, a long jump apart. Keep moving.
 const crumbleRun=(k:number)=>{
  wp(pt(x,-28),g)
  for(let j=0;j<k;j++){const lx=at(x,70+j*236,88),ly=g-(j%2?70:4);w.crumbles.push([lx,ly,88]);w.coins.push([lx+44,ly-44]);wp(lx+44,ly)}
  x+=d*(k*236+60);wp(pt(x,44),g)
 }
 // A pit crossed on islands that slide from side to side. Time each jump.
 const islands=(k:number)=>{
  wp(pt(x,-28),g)
  for(let j=0;j<k;j++){w.movers.push([at(x,64+j*250,212),g-8-(j%2)*64,100,112,190+j*26,j*70,0]);wp(0,0,3,w.movers.length-1)}
  x+=d*(k*250+100);wp(pt(x,44),g)
 }
 // A gap too wide for any jump. Climb to the post and throw a rope across to make a bridge.
 const rope=()=>{
  const s=x;road(220)
  const l=at(s,50,96),far=pt(s,680)
  w.ledges.push([l,g-150,96]);w.ropes.push([l+48,g-150,Math.min(x,far),Math.max(x,far),g]);w.coins.push([l+48,g-200])
  wp(l+48,g-150,1,w.ropes.length-1);x=far;wp(pt(x,44),g)
 }
 // The key is at the top of a hard climb: a ledge that falls, an island that slides and a blade to pass. The door waits beyond.
 const tower=()=>{
  const s=x;road(820,2)
  let top=[0,0]
  for(let k=1;k<=4;k++){
   const lx=at(s,170+(k%2?0:150),k===4?130:84),ly=g-k*150
   if(k===2)w.crumbles.push([lx,ly,84])
   else if(k===3){w.movers.push([lx-20,ly,96,96,230,0,0]);wp(0,0,3,w.movers.length-1);continue}
   else w.ledges.push([lx,ly,k===4?130:84])
   w.coins.push([lx+42,ly-40]);wp(lx+42,ly);top=[lx,ly]
  }
  w.blades.push([pt(s,250),g-690,150,20])
  w.keys.push([top[0]+65,top[1]-34]);wp(top[0]+65,top[1])
  wp(pt(x,-90),g);door(3,w.keys.length-1)
 }
 // One plate for each player, up to three, each on its own pillar. The door opens when every plate is stood on at the same moment.
 const plates=()=>{
  const count=Math.min(n,3),s=x,id=w.gates.length
  road(280+count*320)
  for(let k=0;k<count;k++){
   const o=210+k*320,ll=at(s,o-70,84),pl=at(s,o+40,96)
   w.ledges.push([ll,g-150,84]);w.solids.push([pl,g-300,96,300,leg,1]);w.plates.push([pl+48,g-300,id]);w.coins.push([ll+42,g-190])
   wp(ll+42,g-150);wp(pl+48,g-300,2,id,k)
  }
  wp(pt(x,-90),g);door(4,id)
 }
 // Dart boards that slide up and down. Strike every one to open the door. The high ones need a second jump.
 const darts=(k:number)=>{
  const s=x,id=w.gates.length
  road(300+k*150)
  for(let j=0;j<k;j++)w.targets.push([pt(s,220+j*150),g-160-(j%2)*70,60,150+j*34,j*45,id])
  door(5,id)
 }
 // Creatures that hold a stretch of road. They wake when you come near and do not lock you in.
 const guard=(kind:number,count:number,len=520)=>{for(let j=0;j<count;j++){const px=pt(x,len*(j+1)/(count+1));w.posts.push([px,g,kind,760,px])}road(len,2)}
 // An ambush: they rise out of the ground on both sides once you are among them.
 const ambush=(band:[number,number][],len=620)=>{
  let j=0
  for(const [kind,count] of band)for(let q=0;q<count+Math.floor(count*(n-1)*.25);q++,j++)w.posts.push([pt(x,len/2+(j%2?1:-1)*(150+(j>>1)*70)),g,kind,130,pt(x,len/2)])
  road(len,3)
 }
 // A well in the road drops into a side cave with coins, a heart and a trap. A spring at the far end throws you back out.
 const sidecave=()=>{
  const s=x,len=980,floor=g+DEPTH
  for(const [a,b] of [[0,150],[258,len-220],[len-112,len]])w.solids.push([s+a,g,b-a,96,leg])
  w.solids.push([s,floor,len,900,leg,2,3]);w.wells.push([s+204,g]);w.roofs.push([s,s+len,g+96])
  for(let j=0;j<7;j++)w.coins.push([s+300+j*56,floor-40])
  w.gems.push([s+520,floor-70]);w.spikes.push([s+330,floor,80]);w.jets.push([s+640,floor,30]);w.pads.push([s+len-166,floor])
  w.coins.push([s+len-166,floor-150],[s+len-166,floor-230])
  x+=len
 }
 // A stretch of real cave: a low roof, bats that sweep across and stones that fall. The roof is the gallery above, or solid rock when there is none.
 const cavern=(len:number,roofed=false)=>{
  const s=x,l=at(s,0,len)
  if(roofed)w.solids.push([l,g-1170,len,900,leg,2,2])
  w.roofs.push([l,l+len,g-290]);road(len,3)
  for(let a=220,k=0;a<len-160;a+=250,k++){
   if(k%2)w.drops.push([pt(s,a),g-290]);else w.bats.push([pt(s,a),g-70-(k%4)*22,150,170+k*14,k*50])
  }
 }
 // A door across the road at the pen. Its height is worked out once the whole stage is known.
 const door=(need:number,ref:number)=>w.gates.push({x:d>0?x-46:x+6,y0:g-640,y1:g,u:U(),need,ref})
 const fight=(waves:Wave[],len=980,cage=-1,boss=false,horde=false)=>{
  const s=x;road(len)
  w.encs.push({x0:d>0?s:x+46,x1:d>0?x-46:s,gy:g,top:g-640,u0:U(s),dir:d,waves:scale(waves),cage,boss,horde})
  door(0,w.encs.length-1)
  return s
 }
 // A big fight on wide ground, with two ledges to fight from and a heart waiting on one of them.
 const horde=(waves:Wave[],len=1500)=>{
  const s=fight(waves,len,-1,false,true)
  for(const o of [.3,.66])w.ledges.push([at(s,len*o,150),g-150,150])
  w.gems.push([pt(s,len*.3+75),g-200])
 }
 const cage=(kind:string,waves:Wave[])=>{
  w.cages.push({x:pt(x,620),y:g,kind,hp:10+4*n});fight(waves,1240,w.cages.length-1,false,true)
 }
 const runes=(k:number)=>{
  const s=x,count=k+(n>3?1:0),stones:number[][]=[]
  road(300+count*170)
  for(let j=0;j<count;j++){
   const high=j%2===1
   if(high)w.ledges.push([at(s,150+j*170,120),g-150,120])
   stones.push([pt(s,210+j*170),high?g-150:g])
  }
  // The stones stay lit for less time when more hands can reach them.
  w.runes.push({stones,T:Math.max(190,220+count*62-(n-1)*34)});door(1,w.runes.length-1)
 }
 const lever=()=>{
  const s=x;road(740,2)
  const a=at(s,150,140),b=at(s,340,96),c=at(s,470,120)
  w.ledges.push([a,g-150,140]);w.crumbles.push([b,g-300,96]);w.ledges.push([c,g-450,120])
  w.coins.push([a+70,g-192],[b+48,g-344],[c+60,g-494])
  w.levers.push([c+70,g-450]);wp(a+70,g-150);wp(b+48,g-300);wp(c+70,g-450,1,w.levers.length-1)
  wp(pt(x,-90),g);door(2,w.levers.length-1)
 }
 // The road turns back on itself: a shaft with ledges up its walls, and the next leg leaves from the top the other way.
 // rise is how far up the next leg begins. 'hard' has ledges that fall, 'bats' has one sweeping the shaft, 'lift' has a lift instead of ledges.
 const turn=(rise:number,kind='')=>{
  const F=x,W=320
  road(W)
  const E=x,top=g-rise,k0=Math.ceil(rise/150)-1,sp=rise/(k0+1)
  w.solids.push([d>0?E:E-T,top-270,T,rise+270+thick(),leg])
  if(kind==='lift'){w.movers.push([at(F,12,110),g-14,110,0,320,0,rise-8]);wp(0,0,3,w.movers.length-1)}
  else for(let k=1;k<=k0;k++){
   const lx=at(F,(k0-k)%2?200:24,90),ly=Math.round(g-k*sp)
   if(kind==='hard'&&k%2===0&&k<k0)w.crumbles.push([lx,ly,90]);else w.ledges.push([lx,ly,90])
   w.coins.push([lx+45,ly-40]);wp(lx+45,ly)
  }
  if(kind==='bats')w.bats.push([pt(F,160),g-rise*.55,100,150,0])
  const from=w.legs[leg]
  from.len=Math.abs(E-from.x0)
  leg++;d=-d;x=F;g=base=top
  w.legs.push({x0:F,dir:d,len:0,low:top+T,a:0,b:0,u:from.u+from.len})
  wp(pt(x,70),g)
 }
 const shop=()=>{w.shop=pt(x,290);w.shopY=g;w.says.push([U(pt(x,60)),said++]);road(600)}
 const say=()=>w.says.push([U(pt(x,40)),said++])
 // The camp, and the rock that closes the road behind it.
 const end=()=>{road(700,3);w.exit=pt(x,-330);w.exitY=g;w.exitU=U(w.exit);w.solids.push([d>0?x:x-T,g-420,T,420+thick(),leg])}
 const boss=tr<0?CAPTAIN:TRAITOR
 // Eight stages, each a different shape of climb built around a different trial. Foes hold the road all the way up,
 // and every stage has one big fight where they come in a crowd.
 // The valley wall behind the first step.
 w.solids.push([-T,180,T,1320,0])
 const stage:(()=>void)[]=[
  // 1 The Quiet Road: a bright morning in the meadows, then through the hill and back over the top of it. Worms in the grass, a stone to push,
  // a high way and a low way, a trampoline up the cliff, and a tunnel with a stone to pull and the first Rens waiting in the dark.
  ()=>{road(620,4);blocks([1,2,0,1]);hike(2);say();guard(WORM,3,640);boulder()
   fork(280,()=>{guard(WORM,2,640);barricade();road(480,3)},()=>{road(280,3);gap(160);road(200,2);heart(100);gap(160);road(140,1)})
   spikes();bounce(420);shop()
   tunnel(560,()=>{road(300,2);loose(2);ambush([[WORM,4]]);haul();say();fight([[[REN,2]],[[REN,2],[WISP,2]]])});turn(560)
   road(260,2);guard(BLOOM,1);horde([[[WORM,4],[REN,2]],[[REN,3],[WISP,4]]],1300);end()},
  // 2 Lantern Woods: the road doubles back. Below, sliding islands and a well; above, the key at the top of the tower and the lantern swarm.
  ()=>{road(420,3);islands(2);guard(BLOOM,1);sidecave();fork(300,()=>{blocks([2,1,3]);ambush([[WISP,3]],700);road(320,2)},skyway);hike(2);turn(560)
   road(220,2);say();tower();fight([[[WISP,5]],[[REN,3],[BLOOM,1]]]);shop();cliff(3,true);guard(HOWL,1);horde([[[WISP,6],[REN,2]],[[REN,4],[HOWL,1]],[[WISP,6],[HOWL,2]]]);end()},
  // 3 The Weeping Mill: three floors of the mill, one above the other. A plate for each player, a lift, and the old man in the cage at the top.
  ()=>{road(420,3);jets();cliff(2);plates();say();guard(HOWL,1);turn(620,'lift')
   road(240,2);fight([[[HOWL,2],[REN,2]],[[BLOOM,1],[WISP,4]]]);crumbleRun(4);road(200);blades();ambush([[WISP,4]]);turn(540,'bats')
   road(260,2);shop();cage('tobin',[[[REN,3],[WISP,4]],[[HOWL,2],[REN,3]],[[BRUTE,1],[WISP,4]]]);end()},
  // 4 Brass Foothills: a long stair of rock. Dart boards, Gnashers, a lift up the last face and brutes at the top.
  ()=>{road(420,3);guard(GNASH,1);hike(3);blocks([1,2,3,0,2,1]);darts(3);say();fight([[[BRUTE,1],[GNASH,1]],[[REN,3],[BLOOM,1]]]);cliff(3);fork(300,()=>{jets();barricade();road(360,3)},skyway);bluff();islands(3);road(180);ambush([[IMP,2],[WISP,2]]);lift(450);shop();horde([[[BRUTE,1],[REN,4]],[[GNASH,2],[WISP,6]],[[BRUTE,2],[IMP,2]]]);end()},
  // 5 The Broken Bridge: across the gorge and up its far side. Ropes to throw, islands, a lever up a falling climb, a lift, and Beggles after your coins.
  ()=>{road(380,2);rope();guard(BEG,2);islands(3);road(200);say();fight([[[BEG,3],[REN,3]],[[GNASH,1],[HOWL,2]]]);hike(3);crumbleRun(5);road(160);blades();rope();lever();guard(WARDEN,1);gap(190);road(300,2);lift(360);shop();horde([[[BEG,3],[WISP,6]],[[WARDEN,1],[HOWL,2],[REN,3]],[[BEG,4],[WARDEN,1],[WISP,4]]]);end()},
  // 6 The Deep Cave: down into the mountain, then up through three galleries. Bats, falling stones, Cinder imps, crystals to light, and a friend who turns.
  ()=>{w.cave=true;road(360,2);drop(3);cavern(1300);ambush([[WISP,5]],560);guard(IMP,2,560);runes(3);turn(360,'hard')
   cavern(900);say();fight([[[IMP,2],[GNASH,1]],[[WARDEN,1],[IMP,2]]]);turn(360)
   cavern(520,true);shop();fight([[[boss,1]]],1240,-1,true);road(320,3);cliff(3);end()},
  // 7 The Long Run: the Hollow Tide is behind you from the first step. One long rising road. Do not stop.
  ()=>{w.chase=true;road(760,4);blocks([1,2,1]);spikes();hike(2);crumbleRun(3);road(300,2);barricade();guard(REN,2);cliff(2);jets();islands(2);road(300,2);guard(WISP,3);bluff();blocks([2,2,1,2]);blades();barricade();cliff(2);guard(GNASH,1);gap(180);road(260,2);crumbleRun(4);road(300,2);hike(3);jets();cliff(2);guard(BLOOM,2);islands(2);road(460,4);w.tideEnd=x-200;say();shop();end()},
  // 8 The Crown of Hollowhorn: the road winds round the peak three times. His last guard holds the second turn, and Morrath waits at the top.
  ()=>{road(520,4);shop();cliff(3,true);fork(250,()=>{blades();guard(WARDEN,1,560)},skyway);ambush([[WISP,4]]);turn(560,'hard')
   road(240,2);darts(3);horde([[[REN,4],[WISP,6]],[[HOWL,2],[WARDEN,1],[REN,3]],[[BRUTE,2],[IMP,2],[WISP,4]]]);turn(560,'lift')
   road(300,3);fight([[[KING,1]]],1300,-1,true);end()}
 ]
 stage[lv]()
 const last=w.legs[leg]
 last.len=Math.abs(x-last.x0);w.len=last.u+last.len
 // How far each leg reaches, with the shaft it climbs out of, and the edges of the whole stage.
 w.legs.forEach((l,k)=>{
  const mine=w.solids.filter(r=>r[4]===k)
  l.a=Math.min(...mine.map(r=>r[0]));l.b=Math.max(...mine.map(r=>r[0]+r[2]))
  if(k){if(l.dir<0)l.b=l.x0+420;else l.a=l.x0-420}
 })
 w.x0=Math.min(...w.solids.map(r=>r[0]));w.w=Math.max(...w.solids.map(r=>r[0]+r[2]))
 // Doors and the walls of a fight stop at the rock above them, so a shelf overhead stays clear to walk on.
 const roof=(px:number,py:number)=>{let top=py-640;for(const [rx,ry,rw,rh] of w.solids)if(px>=rx&&px<=rx+rw&&ry+rh<=py-60&&ry+rh>top)top=ry+rh;return top}
 for(const gt of w.gates)gt.y0=roof(gt.x+20,gt.y1)
 for(const e of w.encs)e.top=roof((e.x0+e.x1)/2,e.gy)
 // A stage under the mountain is dark from end to end.
 if(w.cave)w.darks.push([w.x0-2000,w.w+2000,-9000,9000,.9])
 cache.set(key,w)
 return w
}
// Whether a place lies where the daylight does not reach.
export const inDark=(w:World,x:number,y:number)=>w.darks.some(d=>x>d[0]+70&&x<d[1]-70&&y>d[2]&&y<d[3]+30)
// Which leg of the road a point is on: the highest shelf it stands on or above.
export function legAt(w:World,x:number,y:number){
 for(let k=w.legs.length-1;k>0;k--){const l=w.legs[k];if(y<=l.low&&x>=l.a&&x<=l.b)return k}
 return 0
}
// How far along the road a point is, measured the way the road runs.
export function along(w:World,x:number,y:number){
 const l=w.legs[legAt(w,x,y)]
 return l.u+Math.max(0,Math.min(l.len,(x-l.x0)*l.dir))
}
// The first rock at or below a point: where something dropped there comes to rest.
export function under(w:World,x:number,y:number){
 let best=9999
 for(const [rx,ry,rw] of w.solids)if(x>=rx&&x<rx+rw&&ry>=y-2&&ry<best)best=ry
 return best
}

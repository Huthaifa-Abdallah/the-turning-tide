import test from 'node:test'
import assert from 'node:assert/strict'
import {threat,open,EV,HIT,WHY,ROLL,create,tick,advance,buy,blocked,pack,unpack,world,LEFT,RIGHT,JUMP,ATK,ACT,HEARTS,STAGES,type S,type P} from '../src/quest/sim.ts'
import {build,floor,moverX,targetY,REN,WISP,BRUTE,HOWL,BEG,GNASH,TRAITOR,CAPTAIN,KING,WARDEN,BLOOM,IMP} from '../src/quest/world.ts'
import {goods,talk,stages,kits,causes,foeTips,foeName} from '../src/quest/story.ts'

// A simple player for tests. It fights what is near, follows the marked way through the hard climbs and crossings,
// and otherwise walks right and jumps when the road is blocked or missing.
let at:number[]=[],since:number[]=[],still:number[]=[],stageOf=-1
function bot(s:S,i:number){
 const p=s.p[i],w=world(s)
 if(s.lv!==stageOf||s.t<3){stageOf=s.lv;if(s.t<3||!at.length){at=s.p.map(()=>0);since=s.p.map(()=>0);still=s.p.map(()=>0)}}
 if(p.dead||p.away)return 0
 let m=0
 const go=(x:number,slack=8)=>{if(p.x<x-slack)m|=RIGHT;else if(p.x>x+slack)m|=LEFT}
 const face=(x:number)=>{if(Math.sign(x-p.x)!==p.f)m|=x>p.x?RIGHT:LEFT}
 const hop=()=>{if(!p.g||!(p.m&JUMP))m|=JUMP}
 const tap=(bit:number)=>{if(!(p.m&bit))m|=bit}
 const foe=s.foes.filter(f=>f.hp>0&&(!f.r||Math.abs(f.x-p.x)<430)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
 const crate=w.crates.find(([cx,cy],j)=>s.crates[j]>0&&cx>p.x&&cx-p.x<120&&Math.abs(cy-p.y)<80)
 const gate=w.gates.findIndex((g,j)=>!s.gates[j]&&g.x>p.x-60),need=gate<0?-1:w.gates[gate].need
 const enc=w.encs[s.enc]
 // On the Long Run there is no time to stand and fight what guards the road.
 if(foe&&(s.act||!w.chase)){
  const reach=kits[p.h].reach-24
  // A warden only takes blows from behind its shield.
  if(foe.k===WARDEN&&foe.st!==2&&(p.x-foe.x)*foe.ax>0)go(foe.x-foe.ax*110,20)
  else if(Math.abs(foe.x-p.x)>reach)go(foe.x,reach-20);else face(foe.x)
  if(foe.y<p.y-110||(foe.k===GNASH&&foe.st===2&&Math.abs(foe.x-p.x)<150))hop()
  m|=ATK
 }else if(crate){face(crate[0]);m|=ATK|RIGHT
 }else if(s.act&&enc&&enc.cage>=0&&s.cages[enc.cage]>0){
  const c=w.cages[enc.cage];go(c.x-70,10);if(Math.abs(p.x-(c.x-70))<14){face(c.x);m|=ATK}
 }else if(need===1&&p.x>w.gates[gate].x-900){
  const r=w.gates[gate].ref,dark=s.runes[r].map((v,j)=>v===0?j:-1).filter(j=>j>=0),k=dark.length?dark[i%dark.length]:-1
  if(k>=0){
   const [sx,sy]=w.runes[r].stones[k],high=sy<floor(w,sx)-20
   go(sx-110,10)
   if(Math.abs(p.x-(sx-110))<16){face(sx);m|=ATK;if(high&&p.y>sy+40)hop()}
  }
 }else if(need===5&&w.targets.some((tg,k)=>tg[5]===gate&&!s.targets[k]&&p.x>tg[0]-700)){
  const open=w.targets.map((tg,k)=>tg[5]===gate&&!s.targets[k]?k:-1).filter(k=>k>=0),tg=w.targets[open[i%open.length]]
  go(tg[0]-110,10)
  if(Math.abs(p.x-(tg[0]-110))<16){face(tg[0]);m|=ATK;if(targetY(tg,s.t)<p.y-70)hop()}
 }else{
  // Skip marks already passed, then head for the next one if it is close; otherwise just walk on.
  const mark=(k:number)=>{const v=w.path[k];if(!v)return null;return v[2]===3?[moverX(w.movers[v[3]],s.t)+w.movers[v[3]][2]/2,w.movers[v[3]][1],3,v[3],v[4]]:v}
  const here=(v:number[])=>p.g&&Math.abs(p.x-v[0])<(v[2]===3?40:30)&&Math.abs(p.y-v[1])<6
  for(let k=at[i];k<Math.min(w.path.length,at[i]+3);k++){const v=mark(k)!;if(here(v)&&!(v[2]===2&&k===at[i])&&!(v[2]===1&&k===at[i])){at[i]=k+1;since[i]=s.t}}
  // A mark left well behind was passed some other way.
  for(let v=mark(at[i]);v&&v[0]<p.x-260&&(v[2]===0||v[2]===3);v=mark(at[i]))at[i]++
  if(s.t-since[i]>420){at[i]=Math.max(0,at[i]-1);since[i]=s.t}
  const v=mark(at[i])
  if(v&&p.x>v[0]-460){
   const [tx,ty,kind,ref,who]=v,dx=tx-p.x,count=w.plates.filter(pl=>pl[2]===ref).length||1
   if(here(v)){
    if(kind===1){tap(ACT);if(p.m&ACT||m&ACT){at[i]++;since[i]=s.t}}
    else if(kind===2&&i%count===who&&!s.gates[ref])since[i]=s.t
    else{at[i]++;since[i]=s.t}
   }else{
    if(!p.g){go(tx,6);if(p.vy<0)m|=JUMP}                      // in the air: steer, and keep the jump held on the way up
    else{
     const leap=ty<p.y-12||kind===3||!!p.on||floor(w,p.x+Math.sign(dx)*26)>9000
     if(!leap)go(tx,6)
     else if((kind===3||p.on)&&Math.abs(dx)>158){
      // Wait at the brink, of the ground or of the island underfoot, for the gap to close.
      if(p.on){const mv=w.movers[p.on-1],mx=moverX(mv,s.t);go(dx>0?mx+mv[2]-14:mx+14,4)}
      else if(floor(w,p.x+Math.sign(dx)*16)<9000)go(tx,6)
     }
     else{go(tx,6);if(Math.abs(dx)<170)hop()}
    }
   }
  }else{
   m|=RIGHT
   if(floor(w,p.x+26)>9000)hop()
  }
 }
 // Walking into a block or a step: jump it.
 still[i]=p.g&&m&(LEFT|RIGHT)&&Math.abs(p.vx)<.4&&!crate?(still[i]||0)+1:0
 if(still[i]>5&&!(p.m&JUMP))m|=JUMP
 else if(!p.g&&p.vy<0&&m&(LEFT|RIGHT))m|=JUMP
 return m
}
function play(n:number,limit:number){
 const s=create([0,1,2,3,4].slice(0,n),7)
 const times:number[]=[]
 at=[]
 let caught=0
 for(let t=0;t<limit;t++){
  for(const p of s.p){p.hp=HEARTS;p.dead=0}
  tick(s,s.p.map((_,i)=>bot(s,i)))
  if(s.stage===2&&s.st===1)caught++
  if(s.stage===1){times.push(s.t);advance(s)}
  if(s.stage===3){times.push(s.t);break}
 }
 return {s,times,caught}
}
for(const n of [1,3,5])test('A party of '+n+' can climb all eight stages',()=>{
 const {s,times,caught}=play(n,60*60*120)
 assert.equal(s.stage,3,'stopped on stage '+(s.lv+1)+' at x '+s.p.map(p=>Math.round(p.x)).join(',')+' y '+s.p.map(p=>Math.round(p.y)).join(',')+' of '+world(s).w+', fight '+s.enc+', foes '+s.foes.length+', marks '+at.join(','))
 assert.equal(times.length,STAGES)
 console.log('party of '+n+': stage minutes '+times.map(t=>(t/3600).toFixed(1)).join(' ')+'  total '+(times.reduce((a,b)=>a+b,0)/3600).toFixed(0)+' min, coins '+s.p[0].coins+', restarts '+caught)
})
test('Every stage has its words, a trader, a camp and a trial of its own',()=>{
 assert.equal(STAGES,8);assert.equal(stages.length,STAGES);assert.equal(talk.length,STAGES)
 const trials=new Set<string>()
 for(let lv=0;lv<STAGES;lv++)for(const n of [1,5]){
  const w=build(lv,n,n<5?0:-1)
  assert.ok(w.shop>0,'stage '+(lv+1)+' has a trader')
  assert.ok(w.exit>0)
  assert.equal(w.says.length,talk[lv].at.length,'stage '+(lv+1)+' has a line for every marked place')
  // No Ren at the first step: the first fight starts well down the road.
  assert.ok(!w.encs.length||w.encs[0].x0>1500,'stage '+(lv+1)+' opens with road to cross')
  trials.add([w.keys.length,w.plates.length>0,w.targets.length,w.ropes.length,w.movers.length,w.cave,w.chase,w.cages.length].join())
 }
 assert.ok(trials.size>=STAGES,'no two stages are built from the same parts')
 // Only the old man is caged.
 assert.equal(Array.from({length:STAGES},(_,lv)=>build(lv,1,0).cages.length).reduce((a,b)=>a+b,0),1)
})
test('More players meet more and tougher foes, and one unchosen champion turns traitor',()=>{
 const count=(n:number)=>build(4,n,0).encs.reduce((a,e)=>a+e.waves.flat().reduce((b,v)=>b+v[1],0),0)
 assert.ok(count(5)>count(3)&&count(3)>count(1))
 assert.equal(build(2,1,0).plates.length,1);assert.equal(build(2,2,0).plates.length,2);assert.equal(build(2,5,0).plates.length,3)
 assert.equal(create([0,1,2,3,4],3).tr,-1)
 const two=create([0,3],3)
 assert.ok([1,2,4].includes(two.tr))
})
test('Coins are shared, the trader checks purse and place, and a campaign can be saved',()=>{
 const s=create([0,1],5),w=world(s)
 s.coins=[{x:s.p[0].x,y:s.p[0].y-28,vy:0,t:-1}]
 tick(s,[0,0])
 assert.deepEqual(s.p.map(p=>p.coins),[1,1])
 const tonic=goods[0],edge=goods[1]
 assert.equal(blocked(s,0,edge),'Come to the stall.')
 s.p[0].x=w.shop;s.p[0].coins=25
 assert.equal(blocked(s,0,tonic),'Hearts are full.')
 assert.ok(buy(s,0,edge));assert.equal(s.p[0].pow,1);assert.equal(s.p[0].coins,5)
 assert.equal(blocked(s,0,edge),'Not enough coins.')
 const copy=unpack(pack(s))!
 assert.equal(copy.p[0].pow,1);assert.equal(copy.lv,0);assert.equal(copy.tr,s.tr)
})
test('A champion falls at zero hearts and the stage restarts only when all have fallen',()=>{
 const s=create([0,1],9)
 const hit=(p:P)=>{p.hp=1;p.inv=0;p.y=p.sy+500}
 hit(s.p[0]);tick(s,[0,0])
 assert.equal(s.p[0].dead>0,true);assert.equal(s.stage,0)
 assert.ok(s.ev.some(e=>e[1]===5&&e[2]===0&&e[3]===1),'the friend answers the last words')
 hit(s.p[1]);tick(s,[0,0])
 assert.equal(s.stage,2)
 for(let t=0;t<320;t++)tick(s,[0,0])
 assert.equal(s.stage,0);assert.deepEqual(s.p.map(p=>p.hp),[5,5])
})
test('A door with a plate for each of two players opens only while both stand on their plates',()=>{
 const s=create([0,1],4,2),w=world(s),gate=w.gates.findIndex(g=>g.need===4)
 const stand=(p:P,pl:number[])=>{p.x=p.sx=pl[0];p.y=p.sy=pl[1];p.vx=p.vy=0}
 assert.equal(w.plates.length,2)
 s.cam=w.plates[0][0]-600
 stand(s.p[0],w.plates[0]);stand(s.p[1],[w.plates[0][0]-300,400])
 for(let t=0;t<20;t++)tick(s,[0,0])
 assert.equal(s.gates[gate],0,'one player is not enough')
 stand(s.p[1],w.plates[1])
 for(let t=0;t<20;t++)tick(s,[0,0])
 assert.ok(s.gates[gate]>0,JSON.stringify([w.plates,s.p.map(p=>[p.x,p.y,p.g]),s.cam]))
})
test('On the Long Run the Tide sends the party back to the start when it reaches anyone',()=>{
 const s=create([0],6,6)
 assert.ok(world(s).chase)
 let caught=0
 for(let t=0;t<1500&&!caught;t++){tick(s,[0]);if(s.stage===2)caught=s.t}
 assert.ok(caught>300,'a player who stands still is caught, but not at once')
 for(let t=0;t<320;t++)tick(s,[0])
 assert.equal(s.stage,0);assert.ok(s.t<30,'the stage has started again')
 // A player who keeps running stays ahead of it.
 const run=create([0],6,6)
 for(let t=0;t<420;t++)tick(run,[RIGHT|(t%36<18?JUMP:0)])
 assert.equal(run.stage,0);assert.ok(run.p[0].x-run.tide>300,'gap '+(run.p[0].x-run.tide))
})
// One champion and one foe alone on a flat stretch of the first stage.
function duel(k:number,gap=150,hero=0){
 const s=create([hero],11),w=world(s),e=w.encs[0],p=s.p[0],x=(e.x0+e.x1)/2
 s.act=1;s.cam=e.x0-60;p.x=p.sx=x;p.y=p.sy=e.gy;p.inv=0
 const y=k===BEG||k===KING?e.gy-300:k===IMP||k===TRAITOR?e.gy:e.gy-34
 s.foes=[{i:1,k,x:x+gap,y,vx:0,vy:0,hp:900,max:900,t:0,st:0,hit:0,slow:0,born:0,c:0,e:0,ax:-1,ay:0,a:e.x0,b:e.x1,gy:e.gy,r:0}]
 return {s,p,f:s.foes[0]}
}
test('No foe takes a heart without a warning, and every lost heart has a cause with advice',()=>{
 for(const k of [REN,WISP,BRUTE,HOWL,BEG,GNASH,TRAITOR,CAPTAIN,WARDEN,BLOOM,IMP]){
  const {s,p,f}=duel(k)
  let warned=0,run=0,hurts=0,seen=0
  for(let t=0;t<900;t++){
   p.hp=HEARTS
   s.foes=[f];tick(s,[0])
   if(threat(f)){warned=Math.max(warned,++run)}else run=0
   for(const [n,code,,why] of s.ev)if(n>seen){seen=n;if(code===EV.hurt){hurts++;assert.ok(warned>=18,foeName[k]+' struck after only '+warned+' steps of warning');assert.ok(causes[why],'cause '+why+' has words')}}
  }
  assert.ok(hurts>0,foeName[k]+' never lands a blow on someone who stands still')
 }
 for(const why of Object.values(WHY))if(why!==WHY.shot)assert.ok(causes[why])
 for(const k of [10,11,12,13,14])assert.ok(causes[WHY.shot+k])
 assert.equal(foeTips.length,foeName.length)
})
test('A Warden raises its shield, rushes, then stands open: the front blocks, the back and the opening do not',()=>{
 const {s,p,f}=duel(WARDEN,60),order:number[]=[0]
 const hit=(code:number)=>s.ev.some(e=>e[0]>from&&e[1]===code)
 let from=s.evn
 tick(s,[ATK]);assert.ok(hit(EV.clank),'the shield turns a blow from the front');assert.equal(f.hp,900);assert.ok(p.vx<0,'and throws the champion back')
 // From behind.
 p.cd=0;p.x=f.x+50;p.f=-1;f.ax=-1;f.t=1;from=s.evn
 tick(s,[ATK]);assert.ok(s.ev.some(e=>e[0]>from&&e[1]===EV.hit&&e[4]===HIT.weak),'its back is weak')
 for(let t=0;t<420&&order.length<5;t++){p.hp=HEARTS;p.x=f.x-150;tick(s,[0]);if(f.st!==order.at(-1))order.push(f.st)}
 assert.deepEqual(order,[0,3,1,2,0])
 // The opening, struck from the front.
 f.st=2;f.t=0;f.ax=-1;p.x=f.x-50;p.f=1;p.cd=0;from=s.evn;const before=f.hp
 assert.ok(open(f));tick(s,[ATK]);assert.ok(f.hp<before&&!hit(EV.clank))
})
test('A heavy blow breaks the attack of a small foe and not of a brute',()=>{
 for(const [k,breaks] of [[REN,true],[HOWL,true],[BRUTE,false]] as [number,boolean][]){
  const {s,p,f}=duel(k,50)
  if(k===HOWL)f.t=60;else{f.st=1;f.t=5}
  assert.ok(threat(f));p.combo=2;p.ct=50
  tick(s,[ATK])
  assert.equal(s.ev.some(e=>e[1]===EV.hit&&e[4]===HIT.broke),breaks,foeName[k])
  assert.equal(!threat(f),breaks,foeName[k])
 }
})
test('Rolling carries a champion through a shield rush unhurt',()=>{
 const {s,p,f}=duel(WARDEN,90)
 f.st=3;f.t=34;f.ax=-1
 for(let t=0;t<24;t++)tick(s,[t<3?0:ROLL|RIGHT])
 assert.equal(p.hp,HEARTS);assert.ok(p.x>f.x,'and leaves them at its back')
})

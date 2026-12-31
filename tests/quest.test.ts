import test from 'node:test'
import assert from 'node:assert/strict'
import {threat,open,EV,HIT,WHY,ROLL,SKILL,DOME,FALL,INTRO,create,tick,advance,retry,purse,buy,blocked,pack,unpack,world,prologue,scene,might,toughness,danger,LEFT,RIGHT,JUMP,ATK,ACT,HEARTS,STAGES,type S,type P} from '../src/quest/sim.ts'
import {build,under,along,legAt,moverX,moverY,targetY,inDark,T,ROOF,STONE,REN,WISP,BRUTE,HOWL,BEG,GNASH,TRAITOR,CAPTAIN,KING,WARDEN,BLOOM,IMP,WORM} from '../src/quest/world.ts'
import {goods,talk,stages,kits,skills,causes,foeTips,foeName} from '../src/quest/story.ts'
import {beats,wordsOf} from '../src/quest/film.ts'

// A simple player for tests. It fights what is near, follows the marked way through the hard climbs and crossings,
// and otherwise walks the way the road runs, jumping when the road is blocked or missing and jumping again in the air when one jump is not enough.
let at:number[]=[],since:number[]=[],still:number[]=[],stageOf=-1
// Something to stand on at this height: rock, a ledge, an island, a thrown rope or a ledge that has not fallen yet.
function footing(s:S,x:number,y:number){
 const w=world(s)
 if(Math.abs(under(w,x,y-4)-y)<4)return true
 const on=(l:number,ly:number,wd:number)=>x>=l&&x<=l+wd&&Math.abs(ly-y)<8
 return w.ledges.some(l=>on(l[0],l[1],l[2]))||w.crumbles.some((c,j)=>s.crumb[j]<=30&&on(c[0],c[1],c[2]))||w.movers.some(m=>on(moverX(m,s.t),moverY(m,s.t),m[2]))||w.ropes.some((r,j)=>s.ropes[j]&&on(r[2],r[4],r[3]-r[2]))
}
function bot(s:S,i:number){
 const p=s.p[i],w=world(s)
 if(s.lv!==stageOf||s.t<3){stageOf=s.lv;if(s.t<3||!at.length){at=s.p.map(()=>0);since=s.p.map(()=>0);still=s.p.map(()=>0)}}
 if(p.dead||p.away)return 0
 let m=0,jump=false,twice=false,lean=false
 const way=w.legs[legAt(w,p.x,p.y)].dir,pu=along(w,p.x,p.y)
 const go=(x:number,slack=8)=>{if(p.x<x-slack)m|=RIGHT;else if(p.x>x+slack)m|=LEFT}
 const face=(x:number)=>{if(Math.sign(x-p.x)!==p.f)m|=x>p.x?RIGHT:LEFT}
 const tap=(bit:number)=>{if(!(p.m&bit))m|=bit}
 const foe=s.foes.filter(f=>f.hp>0&&Math.abs(f.gy-p.y)<420&&(!f.r||Math.abs(f.x-p.x)<430)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
 const crate=w.crates.find(([cx,cy],j)=>s.crates[j]>0&&(cx-p.x)*way>0&&Math.abs(cx-p.x)<120&&Math.abs(cy-p.y)<80)
 const gate=w.gates.findIndex((g,j)=>!s.gates[j]&&g.u>pu-60),need=gate<0?-1:w.gates[gate].need
 const enc=w.encs[s.enc]
 // On the Long Run there is no time to stand and fight what guards the road.
 if(foe&&(s.act||!w.chase)){
  const reach=kits[p.h].reach-24
  // A warden only takes blows from behind its shield.
  if(foe.k===WARDEN&&foe.st!==2&&!foe.z&&(p.x-foe.x)*foe.ax>0)go(foe.x-foe.ax*110,20)
  else if(Math.abs(foe.x-p.x)>reach)go(foe.x,reach-20);else face(foe.x)
  if(foe.y<p.y-110||(foe.k===GNASH&&foe.st===2&&Math.abs(foe.x-p.x)<150))jump=true
  if(Math.abs(foe.x-p.x)<150&&!p.ab)tap(SKILL)
  m|=ATK
 }else if(crate){face(crate[0]);m|=ATK|(way>0?RIGHT:LEFT)
 }else if(s.act&&enc&&enc.cage>=0&&s.cages[enc.cage]>0){
  const c=w.cages[enc.cage],x=c.x-way*70;go(x,10);if(Math.abs(p.x-x)<14){face(c.x);m|=ATK}
 }else if(need===1&&w.gates[gate].u-pu<900){
  const r=w.gates[gate].ref,dark=s.runes[r].map((v,j)=>v===0?j:-1).filter(j=>j>=0),k=dark.length?dark[i%dark.length]:-1
  if(k>=0){
   const [sx,sy]=w.runes[r].stones[k],high=sy<under(w,sx,sy+10)-20,x=sx-way*80
   go(x,10)
   if(Math.abs(p.x-x)<16){face(sx);m|=ATK;if(high&&p.y>sy+40)jump=true}
  }
 }else if(need===5&&w.targets.some((tg,k)=>tg[5]===gate&&!s.targets[k])&&w.gates[gate].u-pu<1000){
  const open=w.targets.map((tg,k)=>tg[5]===gate&&!s.targets[k]?k:-1).filter(k=>k>=0),tg=w.targets[open[i%open.length]],x=tg[0]-way*80
  go(x,10)
  if(Math.abs(p.x-x)<16){face(tg[0]);m|=ATK;if(targetY(tg,s.t)<p.y-70)jump=true}
 }else{
  // Skip marks already passed, then head for the next one if it is close; otherwise just walk on.
  const mark=(k:number)=>{const v=w.path[k];if(!v)return null;const mv=w.movers[v[3]];return v[2]===3?[moverX(mv,s.t)+mv[2]/2,moverY(mv,s.t),3,v[3],v[4]]:v}
  const here=(v:number[])=>p.g&&Math.abs(p.x-v[0])<(v[2]===3?40:30)&&Math.abs(p.y-v[1])<6
  // A stone still to be moved is never passed by walking over its mark.
  const unmoved=(v:number[])=>v[2]===5||(v[2]===4&&Math.abs(s.blocks[v[3]]-(v[4]>0?w.blocks[v[3]][5]:w.blocks[v[3]][4]))>1)
  for(let k=at[i];k<Math.min(w.path.length,at[i]+3);k++){const v=mark(k)!;if(unmoved(v))break;if(here(v)&&!(v[2]===2&&k===at[i])&&!(v[2]===1&&k===at[i])){at[i]=k+1;since[i]=s.t}}
  // A mark left well behind was passed some other way.
  for(let v=mark(at[i]);v&&along(w,v[0],v[1])<pu-260&&v[1]>p.y-40&&(v[2]===0||v[2]===3);v=mark(at[i]))at[i]++
  // Stuck for a long time: try the mark before this one again, unless it is far back down the road.
  if(s.t-since[i]>420){const back=mark(at[i]-1);if(back&&along(w,back[0],back[1])>pu-300)at[i]--;since[i]=s.t}
  const v=mark(at[i])
  // A stone to move: lean on it until it stands against the wall, or take hold of it and walk it back onto its plate.
  const stone=v&&(v[2]===4||v[2]===5)&&along(w,v[0],v[1])-pu<900?w.blocks[v[3]]:null,bx=stone?s.blocks[v![3]]:0
  if(stone&&v![2]===4&&unmoved(v!)){
   const dn=v![4],mid=bx+stone[2]/2
   if((p.x-mid)*dn>0){go(mid-dn*(stone[2]/2+70),8);if(Math.abs(p.x-mid)<stone[2]/2+40)jump=true}
   else m|=dn>0?RIGHT:LEFT
   lean=true;since[i]=s.t
  }else if(stone&&v![2]===5&&(bx-v![0])*v![4]>8){
   const dn=v![4],near=dn>0?bx-14:bx+stone[2]+14
   if(p.pp===2||Math.abs(p.x-near)<5)m|=ACT|(dn>0?LEFT:RIGHT);else go(near,2)
   lean=true;since[i]=s.t
  }else if(stone&&v![2]===5){at[i]++;since[i]=s.t}
  else if(v&&along(w,v[0],v[1])-pu<460){
   const [tx,ty,kind,ref,who]=v,dx=tx-p.x,side=Math.sign(dx)||way,count=w.plates.filter(pl=>pl[2]===ref).length||1
   const lifts=kind===3&&!!w.movers[ref][6],riding=p.on&&!!w.movers[p.on-1][6]
   // A ledge that has fallen away: wait for it to grow back.
   const gone=kind===0&&w.crumbles.some((c,j)=>c[1]===ty&&Math.abs(c[0]+c[2]/2-tx)<8&&s.crumb[j]>22)
   if(here(v)){
    if(kind===1){tap(ACT);if(p.m&ACT||m&ACT){at[i]++;since[i]=s.t}}
    else if(kind===2&&i%count===who&&!s.gates[ref])since[i]=s.t
    else{at[i]++;since[i]=s.t}
   }else if(!p.g){
    // In the air: steer, keep the jump held on the way up, and jump again at the top if the mark is still above or too far.
    go(tx,6);jump=true
    const drop=Math.max(0,ty-p.y),reach=4.3*Math.sqrt(2*drop/.62)
    twice=ty<p.y-4||Math.abs(dx)>reach*.9+20
   }else if(riding&&ty<p.y-30){
    // On a lift: stand still until it has carried you up.
    const mv=w.movers[p.on-1];go(moverX(mv,s.t)+mv[2]/2,10)
   }else if(gone&&p.g){
    if(footing(s,p.x+side*24,p.y))go(tx,6)
   }else if(lifts&&ty<p.y-50){
    // Waiting for a lift to come down.
    go(tx-side*120,14)
   }else{
    const brink=!footing(s,p.x+side*20,p.y)
    const leap=ty<p.y-12||kind===3||!!p.on||brink
    if(!leap)go(tx,6)
    else if((kind===3||p.on)&&!lifts&&!riding&&Math.abs(dx)>225){
     // Wait at the brink, of the ground or of the island underfoot, for the gap to close.
     if(p.on){const mv=w.movers[p.on-1],mx=moverX(mv,s.t);go(dx>0?mx+mv[2]-14:mx+14,4)}
     else if(!brink)go(tx,6)
    }
    else{go(tx,6);if(Math.abs(dx)<(kind===3||p.on?230:170)||brink)jump=true}
   }
  }else{
   m|=way>0?RIGHT:LEFT
   if(p.g&&under(w,p.x+way*26,p.y-4)>p.y+330&&!footing(s,p.x+way*26,p.y))jump=true
   else if(!p.g){jump=true;twice=under(w,p.x+way*34,p.y-4)>p.y+150}
  }
 }
 // Walking into a block or a step: jump it, and jump again if it is higher than that.
 still[i]=m&(LEFT|RIGHT)&&Math.abs(p.vx)<.4&&!crate&&!lean?(still[i]||0)+1:0
 if(still[i]>5){jump=true;if(!p.g)twice=true}
 else if(!p.g&&m&(LEFT|RIGHT))jump=true
 if(jump){
  if(p.g){if(!(p.m&JUMP))m|=JUMP}
  else if(p.vy<-.6)m|=JUMP
  else if(twice&&p.air&&!(p.m&JUMP))m|=JUMP
 }
 return m
}
function play(n:number,limit:number,heal=true){
 const s=create([0,1,2,3,4].slice(0,n),7)
 const times:number[]=[]
 at=[]
 let caught=0
 for(let t=0;t<limit;t++){
  if(heal)for(const p of s.p){p.hp=HEARTS;p.dead=0}
  tick(s,s.p.map((_,i)=>bot(s,i)))
  if(s.stage===2&&s.st===1)caught++
  if(s.stage===1){times.push(s.t);advance(s)}
  if(s.stage===3){times.push(s.t);break}
 }
 return {s,times,caught}
}
for(const n of [1,3,5])test('A party of '+n+' can climb all eight stages',()=>{
 const {s,times,caught}=play(n,60*60*120)
 assert.equal(s.stage,3,'stopped on stage '+(s.lv+1)+' at x '+s.p.map(p=>Math.round(p.x)).join(',')+' y '+s.p.map(p=>Math.round(p.y)).join(',')+' of '+world(s).x0+'..'+world(s).w+', '+Math.round(along(world(s),s.p[0].x,s.p[0].y))+' of '+Math.round(world(s).len)+' along, fight '+s.enc+', foes '+s.foes.length+', marks '+at.join(',')+' next '+JSON.stringify(world(s).path[at[0]])+' stones '+s.blocks.map(Math.round)+' gates '+s.gates+' g '+s.p.map(p=>p.g+'/'+p.pp)+' act '+s.act)
 assert.equal(times.length,STAGES)
 console.log('party of '+n+': stage minutes '+times.map(t=>(t/3600).toFixed(1)).join(' ')+'  total '+(times.reduce((a,b)=>a+b,0)/3600).toFixed(0)+' min, coins '+s.p[0].coins+', restarts '+caught)
})
test('Every stage has its words, a trader, a camp and a trial of its own',()=>{
 assert.equal(STAGES,8);assert.equal(stages.length,STAGES);assert.equal(talk.length,STAGES)
 const trials=new Set<string>()
 for(let lv=0;lv<STAGES;lv++)for(const n of [1,5]){
  const w=build(lv,n,n<5?0:-1)
  assert.ok(w.shop!==-1,'stage '+(lv+1)+' has a trader')
  assert.ok(w.exitU>0&&w.exitU<w.len)
  assert.equal(w.says.length,talk[lv].at.length,'stage '+(lv+1)+' has a line for every marked place')
  // No Ren at the first step: the first fight starts well down the road.
  assert.ok(!w.encs.length||w.encs[0].u0>1500,'stage '+(lv+1)+' opens with road to cross')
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
 assert.ok([2,4].includes(two.tr))
})
test('Coins are shared, the trader checks purse and place, and a campaign can be saved',()=>{
 const s=create([0,1],5),w=world(s)
 s.coins=[{x:s.p[0].x,y:s.p[0].y-28,vy:0,t:-1}]
 tick(s,[0,0])
 assert.deepEqual(s.p.map(p=>p.coins),[1,1])
 const tonic=goods[0],edge=goods[1]
 assert.equal(blocked(s,0,edge),'Come to the stall.')
 s.p[0].x=w.shop;s.p[0].y=w.shopY;s.p[0].coins=25
 assert.equal(blocked(s,0,tonic),'Hearts are full.')
 assert.ok(buy(s,0,edge));assert.equal(s.p[0].pow,1);assert.equal(s.p[0].coins,5)
 assert.equal(blocked(s,0,edge),'Not enough coins.')
 const copy=unpack(pack(s))!
 assert.equal(copy.p[0].pow,1);assert.equal(copy.lv,0);assert.equal(copy.tr,s.tr)
})
test('A champion falls at zero hearts and the stage restarts only when all have fallen',()=>{
 const s=create([0,1],9)
 const hit=(p:P)=>{p.hp=1;p.inv=0;p.y=p.sy+FALL+40}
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
 stand(s.p[0],w.plates[0]);stand(s.p[1],[w.plates[0][0]-260,w.plates[0][1]+300])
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
 s.foes=[{i:1,k,x:x+gap,y,vx:0,vy:0,hp:900,max:900,t:0,st:0,hit:0,slow:0,born:0,c:0,e:0,ax:-1,ay:0,a:e.x0,b:e.x1,gy:e.gy,r:0,z:0}]
 return {s,p,f:s.foes[0]}
}
test('No foe takes a heart without a warning, and every lost heart has a cause with advice',()=>{
 for(const k of [REN,WISP,BRUTE,HOWL,BEG,GNASH,TRAITOR,CAPTAIN,WARDEN,BLOOM,IMP,WORM]){
  const {s,p,f}=duel(k,k===WORM?90:150)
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

// The height one jump reaches and the height two reach, measured on the real rules.
function leap(twice:boolean){
 const s=create([0],3),p=s.p[0],y0=p.y
 let top=0,far=0
 tick(s,[RIGHT|JUMP])
 for(let t=0;t<200&&!p.g;t++){
  const again=twice&&p.air&&p.vy>-.6
  tick(s,[RIGHT|(p.vy<-.6||(again&&!(p.m&JUMP))?JUMP:0)])
  top=Math.max(top,y0-p.y);far=p.x
 }
 return {top,far:far-140}
}
test('Every champion can jump a second time in the air, once, and the road is built for it',()=>{
 const one=leap(false),two=leap(true)
 assert.ok(one.top>115&&one.top<140,'one jump reaches '+one.top)
 assert.ok(two.top>one.top+85,'a second jump adds height: '+two.top)
 assert.ok(two.far>one.far+70,'and distance: '+one.far+' then '+two.far)
 // Only once: a third press in the air does nothing, and landing gives the second jump back.
 const s=create([0],3),p=s.p[0]
 tick(s,[JUMP]);for(let t=0;t<12;t++)tick(s,[JUMP]);tick(s,[0]);tick(s,[JUMP])
 assert.equal(p.air,0);const v=p.vy
 tick(s,[0]);tick(s,[JUMP]);assert.ok(p.vy>v,'no third jump')
 for(let t=0;t<200&&!p.g;t++)tick(s,[0])
 tick(s,[0]);assert.equal(p.air,1)
 // Ledges on the cliffs are more than one jump apart and well inside two. So is every step of every shaft.
 assert.ok(150>one.top&&150<two.top*.75)
 for(let lv=0;lv<STAGES;lv++){
  const w=build(lv,1,0)
  for(let k=1;k<w.path.length;k++){
   const a=w.path[k-1],b=w.path[k]
   if(a[2]||b[2]||Math.abs(a[0]-b[0])>330)continue
   assert.ok(a[1]-b[1]<two.top*.8,'stage '+(lv+1)+': a step of '+(a[1]-b[1])+' at '+b[0])
  }
 }
})
test('The road climbs: stages rise, some turn back on themselves, and no shelf crowds the one below',()=>{
 const shapes=Array.from({length:STAGES},(_,lv)=>build(lv,1,0).legs.length)
 assert.ok(shapes.filter(n=>n===1).length>=3&&shapes.filter(n=>n>1).length>=3,'straight climbs and winding ones: '+shapes)
 for(let lv=0;lv<STAGES;lv++)for(const n of [1,5]){
  const w=build(lv,n,0)
  assert.ok(w.exitY<=w.spawn[1]-300,'stage '+(lv+1)+' ends '+(w.spawn[1]-w.exitY)+' above its start')
  // Legs change direction at every turn and each begins higher than the last.
  w.legs.forEach((l,k)=>{if(k){assert.equal(l.dir,-w.legs[k-1].dir);assert.ok(l.low<w.legs[k-1].low)}})
  // Ground on a lower leg, wherever a higher leg reaches over it, lies well below that leg, so nobody is taken to be on the wrong one.
  for(const [x,y,wd,,k] of w.solids)for(let j=k+1;j<w.legs.length;j++){
   const l=w.legs[j]
   if(x+wd>l.a&&x<l.b&&wd>T)assert.ok(y>=l.low+200,'stage '+(lv+1)+': ground at '+y+' on leg '+k+' under leg '+j+' whose floor is '+l.low)
  }
  // A long fall is further than any cliff on the road and shorter than the drop to the shelf below an open turn.
  for(let k=1;k<w.legs.length;k++){const rise=w.legs[k-1].low-w.legs[k].low;if(!w.cave)assert.ok(rise>FALL||k===1,'stage '+(lv+1)+' turn '+k+' rises '+rise)}
  // A fight starts where the party walks in, on either side.
  for(const e of w.encs)assert.ok(e.x1-e.x0>900&&e.top<e.gy-250)
 }
})
test('After a long fall a champion stands on safe ground away from the edge, not on the brink',()=>{
 // The pit on the middle floor of the mill: walk to its brink, step off and see where the fall puts them. That floor runs right to left.
 const s=create([0],5,2),w=world(s),p=s.p[0],c=w.crumbles[0],dir=w.legs[legAt(w,c[0],c[1])].dir,edge=dir>0?c[0]-70:c[0]+c[2]+70,on=dir>0?RIGHT:LEFT
 // The fight before the pit is over and its gate is open.
 s.enc=w.encs.length;s.gates=s.gates.map(()=>60)
 p.x=p.sx=edge-dir*300;p.y=p.sy=c[1]+4
 for(let t=0;t<200&&(edge-p.x)*dir>4;t++)tick(s,[on])
 assert.ok(under(w,p.sx+60,p.sy-4)===p.sy&&under(w,p.sx-60,p.sy-4)===p.sy,'the remembered ground has room on both sides')
 assert.ok((edge-p.sx)*dir>=60,'and is '+(edge-p.sx)*dir+' from the brink')
 const hp=p.hp
 for(let t=0;t<200&&p.hp===hp;t++)tick(s,[on])
 assert.equal(p.hp,hp-1);assert.ok((edge-p.x)*dir>=60,'set down '+(edge-p.x)*dir+' from the brink');assert.equal(p.y,p.sy)
 for(let t=0;t<60;t++)tick(s,[0])
 assert.equal(p.hp,hp-1,'and stays there')
})
test('Each champion has an ability of their own on a timer',()=>{
 assert.equal(skills.length,kits.length)
 const use=(hero:number,k:number,gap:number)=>{const d=duel(k,gap,hero);d.p.inv=0;tick(d.s,[SKILL]);return d}
 // Cinder dashes through a foe, cuts it and cannot be hurt on the way.
 {const {s,p,f}=use(0,REN,90),x=p.x;f.st=2;f.ax=-1;for(let t=0;t<16;t++)tick(s,[0]);assert.ok(p.x>x+150);assert.ok(f.hp<900);assert.equal(p.hp,HEARTS)}
 // Vulcan's quake hurts, dazes and opens what is near, even a shut Thornbloom.
 {const {s,p,f}=use(1,BLOOM,90);assert.ok(f.hp<900&&f.z>0&&open(f));const hp=f.hp;p.cd=0;tick(s,[ATK]);assert.ok(f.hp<hp,'a dazed bloom cannot turn a blow')}
 // Sol's dome keeps him and a friend inside it from harm, and stops a shot at its skin.
 {const s=create([2,0],8),w=world(s),e=w.encs[0],[sol,pal]=s.p
  for(const p of s.p){p.x=p.sx=(e.x0+e.x1)/2;p.y=p.sy=e.gy;p.inv=0}
  pal.x+=DOME-30;s.act=1
  tick(s,[SKILL,0]);assert.ok(sol.abt>0)
  s.shots.push({k:10,x:pal.x+DOME+60,y:pal.y-30,vx:-6,vy:0,o:-1,d:1,t:200,p:0,h:0,big:0})
  s.foes=[{i:1,k:REN,x:pal.x+20,y:pal.y-30,vx:0,vy:0,hp:900,max:900,t:0,st:2,hit:0,slow:0,born:0,c:0,e:0,ax:-1,ay:0,a:e.x0,b:e.x1,gy:e.gy,r:0,z:0}]
  for(let t=0;t<40;t++)tick(s,[0,0])
  assert.deepEqual(s.p.map(p=>p.hp),[HEARTS,HEARTS]);assert.equal(s.shots.length,0)
  pal.x=sol.x+DOME+200;pal.inv=0;s.foes[0].x=pal.x+10;s.foes[0].st=2;s.foes[0].t=0
  for(let t=0;t<10;t++)tick(s,[0,0])
  assert.equal(pal.hp,HEARTS-1,'outside the dome there is no such luck')}
 // Ripple stills every foe near her: it neither moves nor bites until the water lets go.
 {const {s,p,f}=use(3,REN,100),x=f.x;assert.ok(f.z>150);for(let t=0;t<120;t++)tick(s,[0]);assert.equal(f.x,x);assert.equal(p.hp,HEARTS)}
 // Marina's riptide drags a foe from across the fight to her blade.
 {const {s,p,f}=use(4,REN,330);for(let t=0;t<40;t++)tick(s,[0]);assert.ok(Math.abs(f.x-p.x)<130,'pulled to '+(f.x-p.x));assert.ok(f.hp<900)}
 // The timer: nothing happens on a second press until it has run out.
 {const {s,p}=use(1,REN,100);assert.equal(p.ab,skills[1].cd-0);const n=s.evn;tick(s,[0]);tick(s,[SKILL]);assert.ok(!s.ev.some(e=>e[0]>n&&e[1]===EV.skill))
  p.ab=1;tick(s,[0]);tick(s,[SKILL]);assert.ok(s.ev.some(e=>e[0]>n&&e[1]===EV.skill))}
})
test('Foes hold the whole road, and every stage but the chase has one fight where they come in a crowd',()=>{
 for(let lv=0;lv<STAGES;lv++){
  const w=build(lv,1,0),hordes=w.encs.filter(e=>e.horde)
  assert.ok(w.posts.length>=2,'stage '+(lv+1)+' has creatures on the road outside its fights')
  if(w.chase||lv===5)continue
  assert.equal(hordes.length,1,'stage '+(lv+1))
  const crowd=Math.max(...hordes[0].waves.map(v=>v.reduce((a,x)=>a+x[1],0))),usual=Math.max(0,...w.encs.filter(e=>!e.horde&&!e.boss).flatMap(e=>e.waves.map(v=>v.reduce((a,x)=>a+x[1],0))))
  assert.ok(crowd>=6&&crowd>=usual,'stage '+(lv+1)+' crowd of '+crowd+' against '+usual)
 }
 // The road guards are spread along it, not gathered at one place.
 const w=build(3,1,0),us=w.posts.map(p=>along(w,p[0],p[1])).sort((a,b)=>a-b)
 assert.ok(us[us.length-1]-us[0]>w.len*.4)
})
test('A climb can start on any stage, with coins for the stages below it',()=>{
 assert.equal(purse(0),0)
 for(let lv=0;lv<STAGES;lv++){
  const s=create([0,3],5,lv),w=world(s)
  assert.equal(s.lv,lv);assert.equal(s.stage,0)
  assert.deepEqual(s.p.map(p=>[p.coins,p.hp]),[[purse(lv),HEARTS],[purse(lv),HEARTS]])
  assert.equal(s.saved,lv>2?1:0,'past the mill Old Tobin is already free')
  assert.ok(lv===0||purse(lv)>purse(lv-1))
  // There is a stall to spend them at, wherever on the mountain it stands, and it sells.
  const edge=goods.find(g=>g.id==='edge')!,q=s.p[0],was=[q.x,q.y,q.coins]
  assert.ok(w.shop!==-1);q.x=w.shop;q.y=w.shopY;q.coins=Math.max(q.coins,25)
  assert.equal(blocked(s,0,edge),'','the stall on stage '+(lv+1)+' sells');[q.x,q.y,q.coins]=was
  // A restart of the stage gives the purse back, and the party can play from the first step.
  s.p[0].coins=0;retry(s);assert.equal(s.p[0].coins,purse(lv))
  for(let k=0;k<40;k++)tick(s,[RIGHT,0])
  assert.ok(s.p[0].x>w.spawn[0]+100&&s.p[0].hp===HEARTS)
 }
 // A saved climb keeps its own coins, not the starting purse.
 const kept=create([1],9,4);kept.p[0].coins=7
 assert.equal(unpack(pack(kept))!.p[0].coins,7)
})

// A champion set down somewhere on a stage, standing still.
function put(s:S,x:number,y:number,i=0){const p=s.p[i];p.x=p.sx=x;p.y=p.sy=y;p.vx=p.vy=0;p.g=true;p.inv=0;return p}
test('The first stage is the meadows by moonlight: worms come first, and nothing is a Ren until the tunnel',()=>{
 const w=build(0,1,0)
 assert.ok(stages[0].meadow)
 assert.equal(w.posts[0][2],WORM,'the first creature on the road is a worm')
 assert.deepEqual(talk[0].at[0][0][0],'lead','whoever gets there first speaks')
 const firstRen=Math.min(...w.encs.map(e=>e.u0))
 assert.ok(w.posts.filter(p=>along(w,p[0],p[1])<firstRen).every(p=>p[2]===WORM),'only worms before the first fight')
 // A worm rears up before it snaps, bites someone who stands still and lies open afterwards.
 const s=create([0],11),p=put(s,w.posts[0][0]-60,w.posts[0][1])
 let seen=new Set<number>(),hurt=false
 for(let t=0;t<600&&!hurt;t++){tick(s,[0]);for(const f of s.foes){seen.add(f.st);if(f.st===3)assert.ok(open(f))}hurt=p.hp<HEARTS}
 assert.ok(hurt&&seen.has(1)&&seen.has(2))
})
test('A trampoline throws a champion to the top of a cliff no jump can reach',()=>{
 const s=create([0],3),w=world(s),pad=w.pads[0],p=put(s,pad[0]-60,pad[1])
 assert.ok(pad[2]>22,'it throws harder than a spring')
 let top=pad[1]
 for(let t=0;t<200;t++){tick(s,[RIGHT]);top=Math.min(top,p.y);if(p.g&&p.y<pad[1]-300)break}
 assert.ok(p.g&&p.y<=pad[1]-400,'landed '+(pad[1]-p.y)+' up')
 assert.ok(pad[1]-top>420&&pad[1]-top<560,'the bounce reaches '+(pad[1]-top))
 // A second jump pressed on the way up never slows the bounce.
 const q=create([0],3),r=put(q,pad[0],pad[1])
 tick(q,[0]);const v=r.vy;tick(q,[JUMP]);assert.ok(r.vy<=v+1)
})
test('A stone can be pushed to a wall to climb it, and pulled where it cannot be pushed',()=>{
 const s=create([0],3),w=world(s),[a,b]=w.blocks,wall=a[5]+a[2]
 // Without the stone the wall is too high: the champion leans on it and jumps, and stays below.
 const p=put(s,wall-30,a[1])
 let best=p.y
 for(let t=0;t<200;t++){tick(s,[RIGHT|(t%3?JUMP:0)]);best=Math.min(best,p.y)}
 assert.ok(p.y>=a[1]-STONE[1]-1&&best>a[1]-275,'two jumps reach '+(a[1]-best))
 // Leaning on the stone slides it, and it stops at the wall.
 const t2=create([0],3),q=put(t2,a[0]-40,a[1])
 for(let t=0;t<600&&t2.blocks[0]<a[5];t++){tick(t2,[RIGHT]);assert.ok(q.x+13<=t2.blocks[0]+.01,'never inside the stone')}
 assert.equal(t2.blocks[0],a[5]);assert.ok(t2.ev.some(e=>e[1]===EV.push))
 // From its top, two jumps reach the road above.
 put(t2,a[5]+a[2]/2,a[1]-a[3])
 for(let t=0;t<200&&!(q.g&&q.y<a[1]-200);t++)tick(t2,[RIGHT|(q.g||q.vy<-.6||(q.air&&!(q.m&JUMP))?JUMP:0)])
 assert.ok(q.g&&q.y<=a[1]-270,'stands '+(a[1]-q.y)+' up')
 // The second stone stands against its door. Pushing does nothing; holding on and walking away brings it onto the plate, and the door opens.
 const u=create([0],3),r=put(u,b[0]-14,b[1]),gate=w.plates[0][2]
 for(let t=0;t<60;t++)tick(u,[RIGHT])
 assert.equal(u.blocks[1],b[0],'it cannot be pushed through the door');assert.equal(u.gates[gate],0)
 put(u,b[0]-14,b[1])
 for(let t=0;t<400&&!u.gates[gate];t++){tick(u,[ACT|LEFT]);assert.equal(r.f,1,'the champion keeps facing the stone')}
 assert.ok(u.gates[gate]>0&&u.blocks[1]<b[0]-100,'pulled to '+u.blocks[1])
 // A champion standing on the plate is not heavy enough.
 const v=create([0],3);put(v,w.plates[0][0],w.plates[0][1])
 for(let t=0;t<30;t++)tick(v,[0])
 assert.equal(v.gates[gate],0)
})
test('The road forks, runs through the dark and turns back over itself',()=>{
 const w=build(0,1,0),tunnel=w.darks[0]
 assert.ok(w.solids.some(r=>r[6]===1),'a high way over the low one')
 assert.ok(w.gems.length>0,'with a heart on it')
 assert.ok(inDark(w,(tunnel[0]+tunnel[1])/2,tunnel[3]-50)&&!inDark(w,w.spawn[0],w.spawn[1])&&!inDark(w,tunnel[0]-200,tunnel[3]-50))
 assert.ok(w.encs[0].x0>tunnel[0]&&w.encs[0].x1<tunnel[1],'the first Rens wait in the tunnel')
 assert.equal(tunnel[3]-40-tunnel[2],ROOF)
 // Forks on other stages too, and the cave is dark from end to end.
 assert.ok([1,3,7].every(lv=>build(lv,1,0).solids.some(r=>r[6]===1)))
 const cave=build(5,1,0);assert.ok(inDark(cave,cave.spawn[0],cave.spawn[1]))
})
test('Foes grow with the party\'s weapons, and the mountain eases or presses with how the climb is going',()=>{
 const s=create([0],5),base=toughness(s)
 assert.equal(might(s),1);assert.equal(danger(s),'Medium to hard')
 s.p[0].pow=3;s.p[0].quick=1
 const gain=might(s),harder=toughness(s)/base
 assert.ok(gain>2.5&&harder>1.5&&harder<gain,'weapons gained '+gain+', foes '+harder)
 // A stage that cost no hearts turns the heat up; falling and starting again turn it down.
 const heat=s.heat;s.stage=1;advance(s);assert.ok(s.heat>heat);assert.equal(s.lv,1)
 const hot=s.heat;retry(s);assert.ok(s.heat<hot)
 s.heat=0;assert.equal(danger(s),'Medium');s.heat=1;assert.equal(danger(s),'Hard')
 // A new foe on the same stage is tougher for a sharper party, and the heat is kept in a saved climb.
 const hp=(pow:number,h:number)=>{const q=create([0],5,1),w=world(q);q.p[0].pow=pow;q.heat=h;put(q,w.posts[0][4],w.posts[0][1]);tick(q,[0]);return q.foes[0].max}
 assert.ok(hp(3,.35)>hp(0,.35)&&hp(0,1)>hp(0,0))
 s.heat=.8;assert.equal(unpack(pack(s))!.heat,.8)
})
// One press of a key, then letting go: a click.
const press=(s:S,m:number,who=0)=>{const on=s.p.map((_,i)=>i===who?m:0);tick(s,on);tick(s,s.p.map(()=>0))}
test('A new climb opens with a scene that is watched: the leader clicks it on, and then Morrath is seen on the road',()=>{
 const s=create([0,3],5),x=s.p[0].x
 assert.equal(s.scene,0);prologue(s);assert.equal(s.scene,1);assert.equal(scene(s),null)
 // Nobody moves while it plays, and only the leader's clicks count.
 for(let t=0;t<60;t++)tick(s,[RIGHT,RIGHT])
 assert.equal(s.p[0].x,x);assert.equal(s.t,0)
 for(let k=0;k<4;k++)press(s,ATK,1)
 assert.equal(s.scene,1,'the second player cannot click the story on')
 // A line types itself out. The first click finishes it and the next one moves on.
 const typed=Math.ceil(beats[0].text.length*1.7)+10
 assert.ok(s.sct<typed);press(s,JUMP);assert.equal(s.scene,1);assert.ok(s.sct>=typed)
 for(let t=0;t<10;t++)tick(s,[0,0])
 press(s,ATK);assert.equal(s.scene,2)
 // Clicked through to the end: every beat in order, each click that does something is heard, and both dodges are made.
 const seen=new Set<number>(),made:number[]=[];let read=0,guard=0
 while(s.scene&&guard++<4000){
  const b=beats[s.scene-1];seen.add(s.scene-1)
  if(b.kind===1)tick(s,[0,0]);else{for(let t=0;t<22;t++)tick(s,[0,0]);press(s,ATK)}
  for(const e of s.ev)if(e[0]>read){read=e[0];if(e[1]===EV.click&&e[3])made.push(e[3])}
 }
 assert.equal(s.scene,0);assert.equal(seen.size,beats.length-1,'every beat after the first was shown')
 assert.deepEqual(made,[1,1],'both dodges made')
 // Then the road, with Morrath on it: still nobody moves, until it is over or a press ends it.
 assert.deepEqual(scene(s)![0],3)
 for(let t=0;t<40;t++)tick(s,[RIGHT,0]);assert.equal(s.p[0].x,x)
 press(s,JUMP);assert.equal(scene(s),null)
 for(let t=0;t<40;t++)tick(s,[RIGHT,0])
 assert.ok(s.p[0].x>x+100)
 // Left quite alone the scene still reaches its end: lines move on by themselves, clicks are made for a leader who is not there, and a dodge not made is a blow taken.
 const q=create([1],5);prologue(q);let missed=0,steps=0
 for(;q.scene&&steps<60*600;steps++){tick(q,[0]);if(q.ok===2)missed=1}
 assert.equal(q.scene,0);assert.ok(missed,'the blow lands');assert.ok(steps>60*120,'unwatched it takes '+Math.round(steps/60)+' seconds')
 // Holding the use key for a second passes it by. A saved climb does not show it again.
 const k=create([2],5);prologue(k);for(let t=0;t<59;t++)tick(k,[ACT]);assert.ok(k.scene);tick(k,[ACT]);assert.equal(k.scene,0)
 assert.equal(unpack(pack(s))!.scene,0)
 // The script: seven pictures and a title, a fight to watch with two dodges, three blows and a finish, and words for a party without Vulcan.
 assert.deepEqual([...new Set(beats.map(b=>b.shot))],[0,1,2,3,4,5,6,7])
 assert.equal(beats.filter(b=>b.kind===3).length,2);assert.ok(beats.some(b=>b.kind===4&&b.n>=6))
 const ask=beats.find(b=>b.alt)!;assert.notEqual(wordsOf([0,3],ask),wordsOf([1,3],ask))
 // Vulcan saw it all and called the others: he is never the one who turns.
 for(let seed=1;seed<40;seed++)for(const picks of [[0],[0,3],[2,3,4],[0,2,3,4]])assert.notEqual(create(picks,seed).tr,1)
 assert.equal(create([0,2,3,4],5).tr,-1)
})

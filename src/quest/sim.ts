// Story mode rules. One fixed step moves everything, the same way on the server and on every player's machine.
// Nothing here touches the page, the clock or Math.random, so a state and its inputs always give the same next state.
import {kits,skills} from './story.ts'
import {build,under,along,legAt,moverX,moverY,targetY,batX,CRATE,JET,STAGES,REN,WISP,BRUTE,HOWL,BEG,GNASH,TRAITOR,CAPTAIN,KING,WARDEN,BLOOM,IMP,WORM,type World,type Enc} from './world.ts'
import {beats,wordsOf,SAY,AUTO,DO,DODGE,MASH} from './film.ts'
export {STAGES}
export const LEFT=1,RIGHT=2,JUMP=4,ATK=8,ROLL=16,SPELL=32,ACT=64,SKILL=128
export const HEARTS=5
export type P={h:number,x:number,y:number,vx:number,vy:number,f:number,g:boolean,hp:number,inv:number,cd:number,roll:number,rcd:number,
 sp:number,scd:number,pow:number,quick:number,ward:number,dead:number,away:boolean,m:number,pm:number,coins:number,kills:number,
 sx:number,sy:number,sw:number,coy:number,buf:number,pad:number,combo:number,ct:number,on:number,whirl:number,
 // air is the second jump, still unspent. ab counts down to the champion's own ability, abt runs while it lasts. lag counts steps spent too far from the party.
 // pp is 1 while leaning on a stone to push it and 2 while holding one to pull.
 air:number,ab:number,abt:number,lag:number,pp:number}
// ax and ay hold a foe's chosen direction. a, b and gy are the stretch of ground it keeps to. r marks a road guard, which never locks a gate.
// z counts down while it is frozen or dazed: it does nothing at all until then.
export type Foe={i:number,k:number,x:number,y:number,vx:number,vy:number,hp:number,max:number,t:number,st:number,hit:number,slow:number,born:number,c:number,e:number,ax:number,ay:number,a:number,b:number,gy:number,r:number,z:number}
// Champions fight up close and throw nothing. Shot kinds 10 to 14 belong to foes: bolt, burr, thorn, ground wave, coal bomb.
export type Shot={k:number,x:number,y:number,vx:number,vy:number,o:number,d:number,t:number,p:number,h:number,big:number}
export type Coin={x:number,y:number,vy:number,t:number}
export type S={lv:number,n:number,tr:number,seed:number,t:number,total:number,cam:number,p:P[],foes:Foe[],shots:Shot[],coins:Coin[],
 enc:number,act:number,wave:number,gates:number[],runes:number[][],levers:number[],cages:number[],crates:number[],drops:number[],gems:number[],
 keys:number[],targets:number[],ropes:number[],crumb:number[],posted:number[],blocks:number[],fires:number[][],tide:number,said:number,
 stage:number,st:number,ev:number[][],evn:number,fid:number,saved:number,falls:number,got:number,slain:number,cp:string,
 // heat is how hard the mountain is pressing, from 0 for a fair fight to 1 for a hard one. lost counts the hearts taken on this stage.
 heat:number,lost:number,
 // intro counts down through the opening of a new climb. Nothing moves until it reaches 0.
 intro:number,
 // The scene that opens a new climb is watched, not played. scene is the beat of it now showing, counted from 1, or 0 once it is over.
 // sct counts the steps of that beat, clk the clicks it has had, sca the step of the last click, and ok how a dodge went: 1 made, 2 missed.
 // skip counts how long the use key has been held to pass the whole scene by.
 scene:number,sct:number,clk:number,sca:number,ok:number,skip:number}
// Events let the screen play sounds, lines and effects. Each is [serial, code, a, b].
export const EV={coin:1,hit:2,kill:3,hurt:4,fall:5,shot:6,cast:7,gate:8,say:9,free:10,wave:11,clear:12,block:13,bell:14,shield:15,jump:16,roll:17,lit:18,lever:19,done:20,fail:21,won:22,boss:23,swing:24,stun:25,crash:26,gem:27,spring:28,warn:29,key:30,steal:31,caught:32,clank:33,skill:34,horde:35,dome:36,push:37,beat:38,click:39}
// What took a heart. 0 to 11 are the foes' own bodies, by kind; 20 and up add 20 to a shot's kind; the rest are the road's own dangers.
export const WHY={shot:20,pit:40,spikes:41,jet:42,blade:43,bat:44,fire:45,stone:46}
// How a blow landed, sent with a hit: plain, the heavy third blow, on a weak moment, or heavy enough to break an attack before it came.
export const HIT={plain:0,heavy:1,weak:2,broke:3}
export type Threat={p:number,how:'dash'|'shot'|'slam'}
const ramp=(t:number,from:number,to:number)=>t>=from&&t<to?(t-from+1)/(to-from):0
// The warning before an attack, from just above 0 to 1 at the moment it comes, or null. The screen draws it and nothing hurts without one.
export function threat(f:Foe):Threat|null{
 if(f.born>0||f.hp<=0||f.z>0)return null
 const as=(p:number,how:Threat['how']):Threat|null=>p>0?{p:Math.min(1,p),how}:null
 if(f.k===REN)return f.st===1?as(f.t/24,'dash'):null
 if(f.k===WISP)return f.st===1?as(f.t/20,'dash'):null
 if(f.k===WORM)return f.st===1?as(f.t/26,'dash'):null
 if(f.k===BRUTE||f.k===CAPTAIN)return f.st===1?as(f.t/34,'dash'):null
 if(f.k===WARDEN)return f.st===3?as(f.t/36,'dash'):null
 if(f.k===GNASH)return f.st===1?as(f.t/30,'dash'):null
 if(f.k===BLOOM)return f.st===1?as(f.t/24,'shot'):null
 if(f.k===HOWL)return as(ramp(f.t%104,50,80),'shot')
 if(f.k===IMP)return as(ramp(f.t%105,42,70),'shot')
 if(f.k===BEG)return f.st===0?as(ramp(f.t,104,131),'dash'):null
 if(f.k===TRAITOR)return f.st===2?as(f.t/28,'dash'):f.st===0?as(ramp(f.t%64,13,35),'shot'):null
 if(f.k===KING&&(f.st===0||f.st===3)){
  const hard=f.st===3
  return as(ramp(f.t%(hard?200:310),116,150),'slam')||as(ramp(f.t%(hard?78:112),34,60),'shot')
 }
 return null
}
// The moment after an attack when a foe has nothing left to guard with. Blows land half as hard again.
export function open(f:Foe){
 if(f.born>0||f.hp<=0)return false
 if(f.z>0)return f.k!==KING
 if(f.k===REN||f.k===BRUTE||f.k===CAPTAIN||f.k===GNASH||f.k===TRAITOR||f.k===WORM)return f.st===3
 if(f.k===WARDEN||f.k===BLOOM||f.k===KING)return f.st===2
 if(f.k===HOWL)return f.t>80&&f.t%104>80
 if(f.k===IMP)return f.t%105>70&&f.t%105<98
 return f.k===BEG&&f.st===1
}
// Small foes lose their attack to a heavy blow. The big ones and the armoured ones do not even notice.
const light=(k:number)=>k===REN||k===WISP||k===HOWL||k===IMP||k===WORM
// Per kind: hearts of damage it can take, speed, size, coins it drops.
const stats=[[6,1.05,26,1],[2,2.4,15,1],[20,.8,46,3],[7,1,26,2],[5,2.7,24,1],[10,0,30,3],[90,2.5,24,12],[90,.85,54,12],[260,0,96,0],[12,.9,30,3],[6,0,28,2],[6,0,22,2],[3,1,16,1]]
export const radius=(k:number)=>stats[k][2]
function emit(s:S,code:number,a=0,b=0,c=0,d=0){s.ev.push([++s.evn,code,a,b,c,d]);if(s.ev.length>32)s.ev.shift()}
function rnd(s:S){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
export const world=(s:S)=>build(s.lv,s.n,s.tr)
const keep=(p:P)=>[p.h,p.hp,p.coins,p.kills,p.sp,p.pow,p.quick]
function player(h:number):P{return {h,x:0,y:0,vx:0,vy:0,f:1,g:false,hp:HEARTS,inv:0,cd:0,roll:0,rcd:0,sp:0,scd:0,pow:0,quick:0,ward:0,dead:0,away:false,m:0,pm:0,coins:0,kills:0,sx:0,sy:0,sw:0,coy:0,buf:0,pad:0,combo:0,ct:0,on:0,whirl:0,air:1,ab:0,abt:0,lag:0,pp:0}}
// A climb that starts above the valley brings the coins a party would have earned on the stages below, to spend at the stall.
export const purse=(lv:number)=>30*Math.max(0,lv)
// picks holds one hero number per player. With fewer than five, one champion nobody chose turns traitor.
// It is never Vulcan: he is the one who saw her taken and called the others together. If he is the only one left out, nobody turns.
// Starting past the mill, Old Tobin is counted as freed, as the story tells it.
export function create(picks:number[],seed:number,lv=0):S{
 const free=[0,2,3,4].filter(h=>!picks.includes(h))
 const s:S={lv,n:picks.length,tr:free.length?free[seed%free.length]:-1,seed:seed>>>0||1,t:0,total:0,cam:0,p:picks.map(h=>({...player(h),coins:purse(lv)})),foes:[],shots:[],coins:[],
  enc:0,act:0,wave:0,gates:[],runes:[],levers:[],cages:[],crates:[],drops:[],gems:[],keys:[],targets:[],ropes:[],crumb:[],posted:[],blocks:[],fires:[],tide:0,said:0,
  stage:0,st:0,ev:[],evn:0,fid:0,saved:lv>2?1:0,falls:0,got:0,slain:0,cp:'',heat:.35,lost:0,intro:0,scene:0,sct:0,clk:0,sca:-999,ok:0,skip:0}
 enter(s);return s
}
// Places everyone at the start of the current stage and resets what belongs to it.
function enter(s:S){
 const w=world(s),zero=(list:unknown[])=>list.map(()=>0)
 s.t=0;s.lost=0;s.cam=Math.max(w.x0,Math.min(w.w-1280,w.spawn[0]-570));s.foes=[];s.shots=[];s.fires=[];s.enc=s.act=s.wave=s.said=s.stage=s.st=0
 s.coins=w.coins.map(([x,y])=>({x,y,vy:0,t:-1}))
 s.gates=zero(w.gates);s.runes=w.runes.map(r=>zero(r.stones));s.levers=zero(w.levers);s.cages=w.cages.map(c=>c.hp)
 s.crates=w.crates.map(c=>c[2]);s.drops=zero(w.drops);s.gems=zero(w.gems);s.keys=zero(w.keys);s.targets=zero(w.targets);s.ropes=zero(w.ropes);s.crumb=zero(w.crumbles);s.posted=zero(w.posts);s.blocks=w.blocks.map(b=>b[0])
 s.tide=w.chase?-420:-1e6
 s.p.forEach((p,j)=>{
  Object.assign(p,{x:w.spawn[0]+j*46,y:w.spawn[1],vx:0,vy:0,f:1,g:true,inv:90,cd:0,roll:0,rcd:0,scd:0,ward:0,dead:0,m:0,pm:0,sw:0,coy:0,buf:0,pad:0,combo:0,ct:0,on:0,whirl:0,air:1,ab:0,abt:0,lag:0,pp:0})
  p.sx=p.x;p.sy=p.y
 })
 s.cp=JSON.stringify(s.p.map(keep))
}
// A new climb from the valley opens in two parts. First the scene of the night she was taken: it is watched like a film, and the leader of
// the party clicks it on, beat by beat (the beats are in film.ts). Then, on the road itself, Morrath is seen carrying her off before anyone can move.
export const INTRO=[0,0,0,360]
export function prologue(s:S){s.scene=1;s.sct=0;s.clk=0;s.sca=-999;s.ok=0;s.skip=0;s.intro=INTRO.reduce((a,b)=>a+b,0)}
// One step of the scene. A click is a fresh press of jump or attack by the leader, who is the first player.
// Words type themselves out: a click finishes them, and the next click moves on. Nothing waits for ever: a leader who is not there is clicked for.
function film(s:S,masks:number[]){
 const lead=s.p[0],m=masks[0]|0,click=!!(m&~lead.m&(JUMP|ATK)),b=beats[s.scene-1]
 s.p.forEach((p,i)=>{p.pm=p.m;p.m=masks[i]|0})
 // Holding the use key for a second passes the whole scene by.
 s.skip=m&ACT?s.skip+1:0
 const next=()=>{s.scene++;s.sct=0;s.clk=0;s.sca=-999;s.ok=0;if(s.scene>beats.length)s.scene=0;else emit(s,EV.beat,s.scene-1)}
 if(!b||s.skip>=60){s.scene=0;return}
 if(!s.sct&&s.scene===1)emit(s,EV.beat,0)
 s.sct++
 const hit=(how=0)=>{s.clk++;s.sca=s.sct;emit(s,EV.click,s.scene-1,how,s.clk)}
 if(b.kind===SAY){
  const typed=Math.ceil(wordsOf(s.p.map(p=>p.h),b).length*1.7)+10
  if(click&&s.sct<typed)s.sct=typed
  else if((click&&s.sct>typed+8)||s.sct>typed+480)next()
 }else if(b.kind===AUTO){if(s.sct>=b.len)next()}
 else if(b.kind===DO||b.kind===MASH){
  // Each click is one knock, one blow, one pull on the rope.
  if(s.clk<b.n&&s.sct>18&&(click||s.sct-Math.max(18,s.sca)>(b.kind===MASH&&s.clk?50:480)))hit()
  if(s.clk>=b.n&&s.sct-s.sca>=b.len)next()
 }else if(b.kind===DODGE){
  // A ring closes on the champion. A click before it shuts carries him clear; no click and the blow lands. The scene goes on either way.
  if(!s.ok&&s.sct>18&&click){s.ok=1;hit(1)}
  else if(!s.ok&&s.sct>=b.len){s.ok=2;hit(2)}
  if(s.ok&&s.sct-s.sca>=80)next()
 }
}
// Which part of the opening on the road is showing and how far through it is, from 0 to 1. Null once play has begun, and while the scene is still being watched.
export function scene(s:S):[number,number]|null{
 if(s.scene||!(s.intro>0))return null
 let at=INTRO.reduce((a,b)=>a+b,0)-s.intro
 for(let k=0;k<INTRO.length;k++){if(at<INTRO[k])return [k,at/INTRO[k]];at-=INTRO[k]}
 return null
}
// The game is meant to stay between a fair fight and a hard one, whatever the party carries.
// might is how much harder the party hits than it did at the start: sharper edges, quicker hands and a spell all count.
export const might=(s:S)=>{const up=s.p.filter(p=>!p.away);return up.reduce((a,p)=>a+(1+.4*p.pow)*(p.quick?1.39:1)*(p.sp?1.08:1),0)/Math.max(1,up.length)}
// Foes grow tougher by three fifths of what the party's weapons have gained, so a better weapon always helps and never makes the road easy.
// On top of that comes the heat: up after a stage that cost few hearts, down when champions fall or the party has to start a stage again.
export const toughness=(s:S)=>(1+(might(s)-1)*.6)*(1+.28*s.heat)
export const danger=(s:S)=>s.heat<.34?'Medium':s.heat<.67?'Medium to hard':'Hard'
const warm=(s:S,by:number)=>{s.heat=Math.max(0,Math.min(1,s.heat+by))}
// The camp at the end of a stage: the fallen stand up with three hearts and everyone else gets one back.
export function advance(s:S){
 if(s.stage!==1||s.lv>=STAGES-1)return
 const each=s.lost/Math.max(1,s.p.filter(p=>!p.away).length)
 warm(s,each<=1?.22:each<=2.5?.1:each>4?-.15:0)
 for(const p of s.p){if(p.dead||p.hp<=0)p.hp=3;else p.hp=Math.min(HEARTS,p.hp+1)}
 s.lv++;s.got=s.slain=0;enter(s)
}
// Everyone fell, or the Tide caught someone: go back to the camp before this stage, as you were then, with at least three hearts.
export function retry(s:S){
 const old=JSON.parse(s.cp) as number[][]
 s.p.forEach((p,j)=>{const v=old[j];p.hp=Math.max(3,v[1]);p.coins=v[2];p.kills=v[3];p.sp=v[4];p.pow=v[5];p.quick=v[6]})
 warm(s,-.25)
 s.got=s.slain=0;enter(s)
}
export const price=(p:P,g:{id:string,cost:number[]})=>g.id==='edge'?g.cost[p.pow]:g.cost[0]
// Why a player cannot buy something, or an empty string when they can.
export function blocked(s:S,i:number,g:{id:string,cost:number[],spell?:number}){
 const p=s.p[i],w=world(s)
 if(!p||p.dead||p.away)return 'You have fallen.'
 // A stall can stand left of where the stage began, on a leg that turned back: only -1 means there is none.
 if(w.shop===-1||Math.abs(p.x-w.shop)>230||Math.abs(p.y-w.shopY)>220)return 'Come to the stall.'
 if(g.id==='tonic'&&p.hp>=HEARTS)return 'Hearts are full.'
 if(g.id==='edge'&&p.pow>=3)return 'As sharp as it gets.'
 if(g.id==='quick'&&p.quick)return 'Already yours.'
 if(g.spell&&p.sp===g.spell)return 'Already yours.'
 if(p.coins<price(p,g))return 'Not enough coins.'
 return ''
}
export function buy(s:S,i:number,g:{id:string,cost:number[],spell?:number}){
 if(blocked(s,i,g))return false
 const p=s.p[i];p.coins-=price(p,g)
 if(g.id==='tonic')p.hp++
 else if(g.id==='edge')p.pow++
 else if(g.id==='quick')p.quick=1
 else if(g.spell){p.sp=g.spell;p.scd=0}
 emit(s,EV.cast,i,9);return true
}
const alive=(p:P)=>!p.dead&&!p.away
function hurt(s:S,i:number,from:number,why:number){
 const p=s.p[i]
 if(p.inv>0||p.roll>0||!alive(p)||s.stage)return
 if(why!==WHY.pit){
  // Cinder cannot be touched while she dashes, and nothing gets through Sol's dome to anyone inside it.
  if(p.h===0&&p.abt>0)return
  if(s.p.some(q=>alive(q)&&q.h===2&&q.abt>0&&dist(q.x,q.y,p.x,p.y)<DOME)){p.inv=30;emit(s,EV.block,i,1);return}
 }
 if(p.ward>0){p.ward--;p.inv=45;emit(s,EV.block,i);return}
 p.hp--;s.lost++;p.inv=80;p.vx=p.x<from?-7:7;p.vy=-6;p.g=false;p.combo=0;p.on=0;p.abt=0
 if(p.hp>0){emit(s,EV.hurt,i,why,from<p.x?-1:from>p.x?1:0);return}
 p.dead=1;s.falls++;warm(s,-.08)
 // The nearest champion still standing answers the last words.
 let near=-1,best=1e9
 s.p.forEach((q,j)=>{if(j!==i&&alive(q)&&Math.abs(q.x-p.x)<best){best=Math.abs(q.x-p.x);near=j}})
 emit(s,EV.fall,i,near,why)
}
const isBoss=(k:number)=>k===TRAITOR||k===CAPTAIN||k===KING
function spawn(s:S,k:number,x:number,y:number,a:number,b:number,gy:number,c=-1,r=0){
 const hp=Math.ceil(stats[k][0]*(1+(isBoss(k)?.65:.4)*(s.n-1))*toughness(s))
 s.foes.push({i:++s.fid,k,x,y,vx:0,vy:0,hp,max:hp,t:Math.floor(rnd(s)*60),st:0,hit:0,slow:0,born:isBoss(k)?70:40,c:c<0?stats[k][3]:c,e:rnd(s)*6.28,ax:1,ay:0,a,b,gy,r,z:0})
}
// Where a kind first appears: flyers overhead, walkers on the ground, the rest drifting just above it.
const startY=(s:S,k:number,gy:number)=>k===BEG||k===KING?gy-300-rnd(s)*60:k===TRAITOR||k===IMP?gy:k===WORM?gy-10:k===BLOOM?gy-40:k===GNASH?gy-28:gy-34-rnd(s)*30
function wave(s:S,w:World){
 const e=w.encs[s.enc]
 for(const [k,count,paid=count] of e.waves[s.wave]){
  // When the mountain is pressing hard, more of the small ones come with each wave.
  const more=isBoss(k)?count:count+Math.floor(count*s.heat*.34)
  for(let j=0;j<more;j++){
   let x=e.x0+140+rnd(s)*(e.x1-e.x0-280)
   // Keep new foes away from where the party stands.
   for(let tries=0;tries<6&&s.p.some(p=>alive(p)&&Math.abs(p.x-x)<230);tries++)x=e.x0+140+rnd(s)*(e.x1-e.x0-280)
   spawn(s,k,isBoss(k)?(e.x0+e.x1)/2+e.dir*180:x,startY(s,k,e.gy),e.x0,e.x1,e.gy,j<paid?-1:0)
  }
 }
 emit(s,e.boss?EV.boss:e.horde&&!s.wave?EV.horde:EV.wave,s.enc,s.wave)
}
// from is where the blow came from. NaN means the blow has no side, like a spell, and gets past shields and shells.
// Answers 0 when there was nothing to hit, 1 for a hit and 2 for a blow that was turned aside.
function damage(s:S,f:Foe,d:number,by:number,from:number,big=0){
 if(f.born>0||f.hp<=0)return 0
 const sided=from===from
 // A frozen or dazed foe cannot hold its guard.
 if((f.k===KING&&f.st===1)||(sided&&f.z<=0&&((f.k===WARDEN&&f.st!==2&&(from-f.x)*f.ax>0)||(f.k===GNASH&&f.st===2)||(f.k===BLOOM&&f.st===0)))){
  emit(s,EV.clank,Math.round(f.k===KING||!sided?f.x:f.x+Math.sign(from-f.x)*radius(f.k)),Math.round(f.y),f.k,by);return 2
 }
 // A Warden has no armour on its back.
 const weak=open(f)||(f.k===WARDEN&&sided),broke=big>0&&light(f.k)&&!!threat(f)
 f.hp-=weak?d*(f.k===KING?2:1.5):d;f.hit=8
 emit(s,EV.hit,Math.round(f.x),Math.round(f.y),broke?HIT.broke:weak?HIT.weak:big?HIT.heavy:HIT.plain,f.x>from?1:-1)
 if(broke){
  if(f.k===REN||f.k===WISP||f.k===WORM){f.st=3;f.t=0}
  else f.t+=f.k===HOWL?81-f.t%104:71-f.t%105
 }
 if(!isBoss(f.k)&&f.k!==BLOOM&&sided)f.vx+=f.x>from?3.5:-3.5
 if(f.hp<=0){
  s.slain++;if(s.p[by])s.p[by].kills++
  for(let j=0;j<f.c;j++)s.coins.push({x:f.x+(j-(f.c-1)/2)*16,y:f.y-10,vy:-5-rnd(s)*3,t:0})
  // A brute breaks apart into wisps.
  if(f.k===BRUTE)for(const side of [-1,1])spawn(s,WISP,f.x+side*40,f.y,f.a,f.b,f.gy,0,f.r)
  emit(s,EV.kill,Math.round(f.x),Math.round(f.y),f.k,f.ax<0?-1:1)
 }
 return 1
}
const dist=(ax:number,ay:number,bx:number,by:number)=>Math.hypot(ax-bx,ay-by)
const shot=(k:number,x:number,y:number,vx:number,vy:number,t:number):Shot=>({k,x,y,vx,vy,o:-1,d:1,t,p:0,h:0,big:0})
function bolt(s:S,k:number,x:number,y:number,tx:number,ty:number,v:number,spread=0){
 const a=Math.atan2(ty-y,tx-x)+spread
 s.shots.push(shot(k,x,y,Math.cos(a)*v,Math.sin(a)*v,260))
}
// A wave that runs along the ground both ways. Jump it.
function quake(s:S,x:number,gy:number){for(const dir of [-1,1])s.shots.push(shot(13,x+dir*30,gy-10,dir*5.2,0,80))}
// Things a player's attack can strike besides foes: rune stones, dart boards, cage locks and barricades.
function strike(s:S,w:World,x:number,y:number,r:number,d:number){
 let used=false
 w.runes.forEach((group,j)=>group.stones.forEach(([sx,sy],k)=>{
  if(s.runes[j][k]>=0&&Math.abs(x-sx)<r+24&&y>sy-76-r&&y<sy+r){if(!s.runes[j][k])emit(s,EV.lit,j,k);s.runes[j][k]=group.T;used=true}
 }))
 w.targets.forEach((tg,j)=>{
  if(!s.targets[j]&&Math.abs(x-tg[0])<r+24&&Math.abs(y-targetY(tg,s.t))<r+26){s.targets[j]=1;emit(s,EV.lit,j,0);used=true}
 })
 w.cages.forEach((c,j)=>{
  if(s.cages[j]>0&&Math.abs(x-c.x)<r+46&&y>c.y-110-r&&y<c.y+r){
   s.cages[j]=Math.max(0,s.cages[j]-d);emit(s,EV.hit,Math.round(x),Math.round(y));used=true
   if(!s.cages[j]){
    // The old man thanks the party: a heart each and a few coins.
    s.saved++;for(const p of s.p)if(alive(p)){p.hp=Math.min(HEARTS,p.hp+1);p.coins+=4}
    emit(s,EV.free,j)
   }
  }
 })
 w.crates.forEach(([cx,cy],j)=>{
  if(s.crates[j]>0&&Math.abs(x-cx)<r+CRATE[0]/2&&y>cy-CRATE[1]-r&&y<cy+r){
   s.crates[j]=Math.max(0,s.crates[j]-d);emit(s,EV.hit,Math.round(x),Math.round(y));used=true
   if(!s.crates[j]){for(let q=0;q<4;q++)s.coins.push({x:cx+(q-1.5)*18,y:cy-60,vy:-6-rnd(s)*3,t:0});emit(s,EV.crash,cx,cy-70)}
  }
 })
 return used
}
// The swing of a blade trap: where its edge is on this step.
export function bladeAt(b:number[],t:number){const a=.95*Math.sin((t+b[3])/34);return [b[0]+Math.sin(a)*b[2],b[1]+Math.cos(a)*b[2],a]}
// How far a loosened stone has fallen.
export const dropY=(d:number[],t:number)=>d[1]+(t>26?.3*(t-26)*(t-26):0)
// A ledge that falls away is gone between these two counts, then grows back.
export const CRUMBLE=[38,170]
// How wide Sol's dome is, and how far down a fall has to go before it counts as a long one.
// A shelf that the road turns up to is always further above the one below than that, and no cliff on the road is as high.
export const DOME=150,FALL=520
// How fast a stone slides when it is pushed, and when it is pulled.
export const PUSH=1.5,PULL=1.25
// Slides a stone along the ground as far as it can go, and answers how far it went. Shut doors, crates, other stones, a step in the ground
// and a champion standing in its way all stop it. Whoever stands on top rides along.
function shove(s:S,w:World,j:number,dx:number,stones:number[][],solids:number[][]){
 const b=w.blocks[j],r=stones[j]
 let nx=Math.max(b[4],Math.min(b[5],r[0]+dx))
 for(const q of solids){
  if(q===r||q[1]>=b[1]-.5||q[1]+q[3]<=r[1]+.5)continue
  if(nx<q[0]+q[2]&&nx+r[2]>q[0])nx=dx>0?Math.min(nx,q[0]-r[2]):Math.max(nx,q[0]+q[2])
 }
 for(const p of s.p)if(alive(p)&&p.y>r[1]+.5&&p.y-54<b[1]){
  if(dx>0&&p.x-13>=r[0]+r[2]-1&&nx+r[2]>p.x-13)nx=Math.max(r[0],p.x-13-r[2])
  if(dx<0&&p.x+13<=r[0]+1&&nx<p.x+13)nx=Math.min(r[0],p.x+13)
 }
 const went=nx-r[0]
 if(!went||went*dx<0)return 0
 for(const p of s.p)if(alive(p)&&p.g&&Math.abs(p.y-r[1])<1&&p.x+13>r[0]&&p.x-13<r[0]+r[2])p.x+=went
 r[0]=nx;s.blocks[j]=nx
 if(s.t%14===0)emit(s,EV.push,Math.round(nx+r[2]/2),b[1])
 return went
}
const inside=(e:Enc,x:number,y:number)=>x>=e.x0&&x<=e.x1&&y>e.top-20&&y<e.gy+90
export function tick(s:S,masks:number[]){
 const w=world(s)
 if(s.scene){film(s,masks);return}
 if(s.intro>0){
  // Nobody moves while the story is told. A jump or an attack from anyone moves it on to its next part, once that part has had a moment.
  const part=scene(s)!
  let skip=false
  s.p.forEach((p,i)=>{const m=masks[i]|0;if(m&~p.m&(JUMP|ATK))skip=true;p.pm=p.m;p.m=m})
  s.intro=Math.max(0,skip&&part[1]*INTRO[part[0]]>30?s.intro-Math.ceil((1-part[1])*INTRO[part[0]]):s.intro-1)
  return
 }
 if(s.stage){
  s.st++
  if(s.stage===2&&s.st>300)retry(s)
  return
 }
 s.t++;s.total++
 const solids=w.solids.slice()
 s.gates.forEach((open,j)=>{const gt=w.gates[j];if(!open)solids.push([gt.x,gt.y0,40,gt.y1-gt.y0+2]);else if(open<60)s.gates[j]++})
 w.crates.forEach(([cx,cy],j)=>{if(s.crates[j]>0)solids.push([cx-CRATE[0]/2,cy-CRATE[1],CRATE[0],CRATE[1]])})
 // A stone that can be moved is rock like any other: it stops a champion and can be stood on.
 const stones=w.blocks.map((b,j)=>{const r=[s.blocks[j],b[1]-b[3],b[2],b[3]];solids.push(r);return r})
 // Everything that can be stood on from above this step: [x, y, width, island number, falling-ledge number].
 const plats=w.ledges.map(l=>[l[0],l[1],l[2],0,0])
 w.movers.forEach((m,j)=>plats.push([moverX(m,s.t),moverY(m,s.t),m[2],j+1,0]))
 w.crumbles.forEach((c,j)=>{if(s.crumb[j]<=CRUMBLE[0])plats.push([c[0],c[1],c[2],0,j+1])})
 w.ropes.forEach((r,j)=>{if(s.ropes[j])plats.push([r[2],r[4],r[3]-r[2],0,0])})
 const enc=w.encs[s.enc],fighting=s.act===1
 // Whoever is furthest along the road. A player left far behind, or outside a fight that has begun, is brought to where that one last stood.
 let lead:P|undefined,far=-1
 for(const p of s.p)if(alive(p)){const u=along(w,p.x,p.y);if(u>far){far=u;lead=p}}
 s.p.forEach((p,i)=>{
  p.pm=p.m;p.m=masks[i]|0
  if(p.away)return
  if(p.dead){if(p.dead<600)p.dead++;return}
  const m=p.m,edge=m&~p.pm
  if(p.inv>0)p.inv--
  if(p.cd>0)p.cd--
  if(p.rcd>0)p.rcd--
  if(p.scd>0)p.scd--
  if(p.sw>0)p.sw--
  if(p.pad>0)p.pad--
  if(p.ct>0&&!--p.ct)p.combo=0
  // Blade storm: blades turn around the champion and cut whatever is close, eight times.
  if(p.whirl>0&&--p.whirl%12===0)for(const f of s.foes)if(dist(f.x,f.y,p.x,p.y-30)<130+radius(f.k))damage(s,f,1.5+p.pow*.5,i,NaN)
  // Standing on an island carries you with it.
  if(p.on){const mv=w.movers[p.on-1];p.x+=moverX(mv,s.t)-moverX(mv,s.t-1);p.y+=moverY(mv,s.t)-moverY(mv,s.t-1)}
  const dir=(m&RIGHT?1:0)-(m&LEFT?1:0)
  if(p.ab>0)p.ab--
  if(p.abt>0)p.abt--
  // Cinder's dash: straight ahead, on the ground or in the air, cutting whatever it passes.
  const dashing=p.h===0&&p.abt>0
  if(dashing)for(const f of s.foes)if(!f.hit&&dist(f.x,f.y,p.x,p.y-30)<46+radius(f.k))damage(s,f,2+p.pow,i,NaN)
  if(edge&ROLL&&!p.rcd&&!dashing){p.roll=14;p.rcd=52;if(dir)p.f=dir;emit(s,EV.roll,i)}
  // A stone within reach: lean on it and it slides, or take hold of it, walk away and it follows.
  let grip=-1,side=0
  p.pp=0
  if(p.g&&!p.roll&&!dashing)for(let j=0;j<stones.length&&grip<0;j++){
   const r=stones[j]
   if(p.y<=r[1]+.5||p.y-54>=r[1]+r[3])continue
   const toward=p.x<r[0]+r[2]/2?1:-1,space=toward>0?r[0]-p.x-13:p.x-13-r[0]-r[2]
   if(space<-4||space>9)continue
   if(dir===toward){grip=j;side=toward;p.pp=1}
   else if(m&ACT){grip=j;side=toward;p.pp=2}
  }
  if(dashing){p.vx=p.f*12.5;p.vy=0}
  else if(p.roll>0){p.roll--;p.vx=p.f*8.6}
  else if(p.pp===2){p.vx=dir===-side?dir*PULL:0;p.f=side}
  else{p.vx+=(dir*4.3-p.vx)*(p.g?.4:.22);if(dir)p.f=dir}
  // One jump from the ground, or just after leaving it, and one more in the air. A press with neither left is kept for the landing.
  if(edge&JUMP){if(!p.g&&!p.coy&&p.air>0&&!dashing){p.vy=Math.min(p.vy,-11.6);p.air=0;emit(s,EV.jump,i,1)}else p.buf=7}else if(p.buf>0)p.buf--
  if(p.g){p.coy=6;p.air=1}else if(p.coy>0)p.coy--
  if(p.buf&&p.coy){p.vy=-12.9;p.buf=p.coy=0;p.g=false;emit(s,EV.jump,i)}
  if(!(m&JUMP)&&p.vy<-7.5&&!p.pad)p.vy+=1.2
  if(!dashing)p.vy=Math.min(p.vy+.62,15)
  if(lead&&lead!==p){
   const behind=far-along(w,p.x,p.y)
   const out=fighting?!inside(enc,p.x,p.y):behind>1500||(behind>260&&(Math.abs(p.x-lead.x)>1150||Math.abs(p.y-lead.y)>700))
   p.lag=out?p.lag+1:0
   if(p.lag>(fighting?2:45)){p.x=lead.sx;p.y=lead.sy;p.vx=p.vy=0;p.sx=p.x;p.sy=p.y;p.lag=0;p.inv=Math.max(p.inv,50)}
  }
  // Sideways first, then up or down, so a wall never steals a landing. A fight that has begun holds whoever is in it.
  let nx=Math.max(w.x0+14,Math.min(w.w-14,p.x+p.vx))
  if(fighting&&inside(enc,p.x,p.y))nx=Math.max(enc.x0+12,Math.min(enc.x1-12,nx))
  if(p.pp===1){const r=stones[grip],need=side>0?nx+13-r[0]:r[0]+r[2]-nx+13;if(need>0)shove(s,w,grip,side*Math.min(PUSH,need),stones,solids)}
  for(const [rx,ry,rw,rh] of solids)if(nx+13>rx&&nx-13<rx+rw&&p.y>ry+.5&&p.y-54<ry+rh){nx=p.x<=rx?rx-13:rx+rw+13;p.vx=0}
  const was=p.x
  p.x=nx
  if(p.pp===2&&(p.x-was)*side<0)shove(s,w,grip,p.x-was,stones,solids)
  let ny=p.y+p.vy;p.g=false;p.on=0
  if(p.vy>=0){
   for(const [rx,ry,rw] of solids)if(p.x+13>rx&&p.x-13<rx+rw&&p.y<=ry+.5&&ny>=ry){ny=ry;p.vy=0;p.g=true}
   for(const [lx,ly,lw,isle,loose] of plats)if(p.x+10>lx&&p.x-10<lx+lw&&p.y<=ly+.5&&ny>=ly){
    ny=ly;p.vy=0;p.g=true;p.on=isle
    if(loose&&!s.crumb[loose-1])s.crumb[loose-1]=1
   }
  }else for(const [rx,ry,rw,rh] of solids)if(p.x+13>rx&&p.x-13<rx+rw&&p.y-54>=ry+rh-.5&&ny-54<ry+rh){ny=ry+rh+54;p.vy=0}   // a roof overhead
  p.y=ny
  // The last safe place to stand is solid rock with room on both sides: never an island, a ledge that falls, a brink or a trap.
  if(p.g&&!p.on&&s.t%2===0){
   const top=under(w,p.x,p.y-4)
   if(top<p.y+3&&under(w,p.x-64,p.y-4)===top&&under(w,p.x+64,p.y-4)===top&&!w.spikes.some(k=>Math.abs(p.x-k[0]-k[2]/2)<k[2]/2+34&&Math.abs(p.y-k[1])<30)
    &&!w.jets.some(k=>Math.abs(p.x-k[0])<64&&Math.abs(p.y-k[1])<30)&&!s.fires.some(k=>Math.abs(p.x-k[0])<90&&Math.abs(p.y-k[1])<30)){p.sx=p.x;p.sy=p.y}
  }
  if(p.y>p.sy+FALL){
   // A long fall: lose a heart and stand back on that safe ground, well away from the edge.
   const was=p.inv;p.inv=0;p.roll=0;hurt(s,i,p.x,WHY.pit);p.inv=Math.max(was,120)
   p.x=p.sx;p.y=p.sy;p.vx=p.vy=0;p.air=1
   // A fall never hands anyone to the Tide: it gives back a little ground.
   if(w.chase)s.tide=Math.min(s.tide,p.sx-300)
  }
  // Traps and things lying on the road.
  const cy=p.y-27
  for(const [sx,sy,sw] of w.spikes)if(p.x>sx-4&&p.x<sx+sw+4&&p.y>sy-18&&p.y<sy+3)hurt(s,i,sx+sw/2,WHY.spikes)
  for(const [jx,jy,ph] of w.jets)if((s.t+ph)%JET[0]<JET[1]&&Math.abs(p.x-jx)<24&&p.y>jy-150&&p.y<jy+3)hurt(s,i,jx,WHY.jet)
  for(const b of w.blades){const [bx,by]=bladeAt(b,s.t);if(dist(bx,by,p.x,cy)<46)hurt(s,i,bx,WHY.blade)}
  for(const b of w.bats){const bx=batX(b,s.t);if(dist(bx,b[1],p.x,cy)<36)hurt(s,i,bx,WHY.bat)}
  for(const [fx,fy] of s.fires)if(Math.abs(p.x-fx)<36&&p.y>fy-34&&p.y<fy+4)hurt(s,i,fx,WHY.fire)
  w.drops.forEach((d,j)=>{
   const st=s.drops[j]
   if(!st&&Math.abs(p.x-d[0])<70&&p.y>d[1]&&p.y<d[1]+340){s.drops[j]=1;emit(s,EV.warn,d[0],d[1])}
   else if(st>26&&Math.abs(p.x-d[0])<30){const y=dropY(d,st);if(y>p.y-70&&y<p.y)hurt(s,i,d[0],WHY.stone)}
  })
  w.pads.forEach(([px,py,power],j)=>{if(p.g&&Math.abs(p.x-px)<32&&Math.abs(p.y-py)<4){p.vy=-(power||21.6);p.g=false;p.pad=60;p.coy=0;emit(s,EV.spring,i,j)}})
  w.gems.forEach(([gx,gy],j)=>{
   if(!s.gems[j]&&dist(gx,gy,p.x,cy)<42){s.gems[j]=1;for(const q of s.p)if(alive(q))q.hp=Math.min(HEARTS,q.hp+1);emit(s,EV.gem,gx,gy)}
  })
  w.keys.forEach(([kx,ky],j)=>{if(!s.keys[j]&&dist(kx,ky,p.x,cy)<46){s.keys[j]=1;emit(s,EV.key,kx,ky)}})
  const kit=kits[p.h]
  if(m&ATK&&!p.cd&&!p.roll){
   p.cd=Math.round(kit.cd*(p.quick?.72:1));p.sw=10
   // Every third blow in a row lands harder and carries further.
   p.combo=p.ct?p.combo+1:1;p.ct=52
   const big=p.combo>=3?1:0
   if(big)p.combo=0
   // A sharper edge adds two fifths of the weapon's own weight each time, so quick and slow weapons gain alike. The third blow counts double.
   const d=kit.dmg*(1+.4*p.pow)*(1+big),y=p.y-30,reach=kit.reach+big*30
   emit(s,EV.swing,i,big)
   for(const f of s.foes){
    const fy=f.y-(f.k===IMP||f.k===TRAITOR?28:0)
    if((f.x-p.x)*p.f>-20&&Math.abs(f.x-p.x)<reach+radius(f.k)&&Math.abs(fy-y)<72+radius(f.k)){
     const landed=damage(s,f,d,i,p.x,big)
     // Steel on steel: the blow bounces, the champion is pushed back and the run of three starts over.
     if(landed===2){p.vx=-p.f*5.5;p.combo=0}
     if(landed!==1)continue
     if(kit.slow)f.slow=kit.slow
     if(!isBoss(f.k)&&f.k!==BLOOM)f.vx+=p.f*(kit.kind===1?6:2)*(1+big)
    }
   }
   strike(s,w,p.x+p.f*reach*.55,y,reach*.5+12,d)
  }
  if(edge&SPELL&&p.sp&&!p.scd){
   emit(s,EV.cast,i,p.sp)
   if(p.sp===1){p.scd=600;for(const f of s.foes)if(dist(f.x,f.y,p.x,p.y-30)<200+radius(f.k))damage(s,f,4+p.pow,i,NaN)}
   if(p.sp===2){p.scd=900;for(const q of s.p)if(alive(q)&&Math.abs(q.x-p.x)<280)q.hp=Math.min(HEARTS,q.hp+1)}
   if(p.sp===3){p.scd=780;p.ward=2}
   if(p.sp===4){p.scd=660;p.whirl=96}
  }
  // The champion's own ability. Each one is different; all of them come back on a timer.
  if(edge&SKILL&&!p.ab&&!p.roll){
   p.ab=skills[p.h].cd;emit(s,EV.skill,i,p.h)
   const near=(f:Foe,r:number)=>f.hp>0&&f.born<=0&&dist(f.x,f.y,p.x,p.y-30)<r+radius(f.k)
   const daze=(f:Foe,z:number)=>{if(f.k!==KING)f.z=Math.max(f.z,isBoss(f.k)?Math.round(z/3):z)}
   const hush=(r:number)=>{for(let j=s.shots.length-1;j>=0;j--)if(s.shots[j].o<0&&dist(s.shots[j].x,s.shots[j].y,p.x,p.y-30)<r)s.shots.splice(j,1)}
   if(p.h===0){p.abt=16;if(dir)p.f=dir}
   else if(p.h===1){
    // Forge quake: thrown, dazed and open, and anything on the road that a blow can break feels it too.
    for(const f of s.foes)if(near(f,250)){damage(s,f,4+p.pow*1.5,i,NaN,1);daze(f,100);if(!isBoss(f.k)&&f.k!==BLOOM)f.vx+=(f.x<p.x?-7:7)}
    hush(250);strike(s,w,p.x,p.y-30,210,6);emit(s,EV.crash,Math.round(p.x),Math.round(p.y))
   }
   else if(p.h===2)p.abt=300
   else if(p.h===3){for(const f of s.foes)if(near(f,340)){daze(f,180);f.slow=Math.max(f.slow,330)}hush(340)}
   else{
    // Riptide: everything that is not rooted or a lord is dragged to just in front of her.
    const tx=p.x+p.f*74
    for(const f of s.foes)if(near(f,380)){
     damage(s,f,2+p.pow,i,NaN);daze(f,60)
     if(isBoss(f.k)||f.k===BLOOM)continue
     f.vx=(tx-f.x)/7.1
     if(f.k===REN||f.k===WISP||f.k===HOWL||f.k===BEG)f.y+=(p.y-34-f.y)*.7
    }
   }
  }
  if(edge&ACT){
   w.levers.forEach(([lx,ly],j)=>{if(!s.levers[j]&&Math.abs(p.x-lx)<60&&Math.abs(p.y-ly)<70){s.levers[j]=1;emit(s,EV.lever,j)}})
   w.ropes.forEach(([rx,ry],j)=>{if(!s.ropes[j]&&Math.abs(p.x-rx)<64&&Math.abs(p.y-ry)<70){s.ropes[j]=1;emit(s,EV.lever,j)}})
  }
 })
 s.crumb.forEach((v,j)=>{if(v>0){s.crumb[j]=v>=CRUMBLE[1]?0:v+1;if(v===CRUMBLE[0])emit(s,EV.crash,w.crumbles[j][0]+40,w.crumbles[j][1])}})
 s.drops.forEach((st,j)=>{
  if(st<=0)return
  s.drops[j]=st+1
  const d=w.drops[j],rest=under(w,d[0],d[1]+40)
  if(dropY(d,st)>=rest){s.drops[j]=-1;emit(s,EV.crash,d[0],rest)}
 })
 for(let j=s.fires.length-1;j>=0;j--)if(--s.fires[j][2]<=0)s.fires.splice(j,1)
 const party=s.p.filter(alive)
 if(party.length){
  // The view sits between the first and last of the party and looks a little the way the road runs.
  const xs=party.map(p=>p.x),way=lead?w.legs[legAt(w,lead.x,lead.y)].dir:1
  let to=(Math.min(...xs)+Math.max(...xs))/2-640+way*70
  if(fighting)to=Math.max(enc.x0-60,Math.min(enc.x1+86-1280,to))
  s.cam+=(Math.max(w.x0,Math.min(w.w-1280,to))-s.cam)*.08
 }
 // The Hollow Tide: slower than a clear run, quicker when the party is far ahead, and it never tires. If it reaches anyone, the stage starts again.
 if(w.chase&&lead){
  if(s.t>150&&s.tide<w.tideEnd)s.tide=Math.min(w.tideEnd,s.tide+2.6+Math.max(0,Math.min(1,(lead.x-s.tide-900)/700))*1.3)
  for(let j=s.foes.length-1;j>=0;j--)if(s.foes[j].x<s.tide)s.foes.splice(j,1)
  if(s.tide<w.tideEnd&&party.some(p=>p.x<s.tide+34)){s.stage=2;s.st=0;emit(s,EV.caught);return}
 }
 // Guards wake when the party comes near.
 w.posts.forEach(([px,py,k,near,tx],j)=>{
  if(s.posted[j]||!party.some(p=>Math.abs(p.x-tx)<near&&Math.abs(p.y-py)<300))return
  s.posted[j]=1;spawn(s,k,px,startY(s,k,py),px-430,px+430,py,-1,1)
 })
 // Fights: walk in, the way back closes, clear every wave and the gate ahead opens.
 if(enc&&!s.act&&party.some(p=>inside(enc,p.x,p.y)&&(p.x-(enc.dir>0?enc.x0:enc.x1))*enc.dir>150)){s.act=1;s.wave=0;wave(s,w)}
 if(s.act===1){
  // A horde does not wait for the last of a wave to fall before it sends the next.
  const left=s.foes.filter(f=>!f.r).length,more=s.wave<enc.waves.length-1
  if(more&&left<=(enc.horde?2:0)){s.wave++;wave(s,w)}
  else if(!more&&!left&&(enc.cage<0||!s.cages[enc.cage])){
   s.act=0;emit(s,EV.clear,s.enc);s.enc++
   if(enc.boss&&s.lv===STAGES-1){s.stage=3;s.st=0;emit(s,EV.won)}
  }
 }
 // A plate is held down by whoever stands on it. A heavy plate only answers to a stone.
 const pressed=(pl:number[])=>pl[3]?w.blocks.some((b,j)=>b[1]===pl[1]&&s.blocks[j]<=pl[0]-18&&s.blocks[j]+b[2]>=pl[0]+18):party.some(p=>p.g&&Math.abs(p.x-pl[0])<42&&Math.abs(p.y-pl[1])<3)
 w.gates.forEach((g,j)=>{
  if(s.gates[j])return
  const open=g.need===0?s.enc>g.ref:g.need===1?s.runes[g.ref].every(v=>v!==0):g.need===2?!!s.levers[g.ref]:
   g.need===3?!!s.keys[g.ref]&&party.some(p=>Math.abs(p.x-g.x)<150&&p.y>g.y0&&p.y<g.y1+40):g.need===4?w.plates.every(pl=>pl[2]!==j||pressed(pl)):w.targets.every((tg,k)=>tg[5]!==j||s.targets[k])
  if(open){s.gates[j]=1;emit(s,EV.gate,j);if(g.need===1)s.runes[g.ref]=s.runes[g.ref].map(()=>-1)}
 })
 for(const group of s.runes)for(let k=0;k<group.length;k++)if(group[k]>0)group[k]--
 // Words tied to places on the road.
 while(s.said<w.says.length&&far>w.says[s.said][0]){emit(s,EV.say,w.says[s.said][1],lead?lead.h:0);s.said++}
 foes(s,party)
 shots(s,w,solids)
 for(let j=s.coins.length-1;j>=0;j--){
  const c=s.coins[j]
  if(c.t>=0){c.t++;c.vy+=.5;c.y+=c.vy;const gy=under(w,c.x,c.y-20)-16;if(c.y>gy){c.y=gy;c.vy=0}}
  let near:P|undefined,best=150
  for(const p of party){const d=dist(p.x,p.y-28,c.x,c.y);if(d<best){best=d;near=p}}
  if(near&&(c.t<0?best<44:c.t>20)){
   if(best<44){
    // A coin picked up by anyone goes into every purse, so the party never has to fight over gold.
    for(const p of s.p)if(!p.away)p.coins++
    s.got++;s.coins.splice(j,1);emit(s,EV.coin,Math.round(c.x),Math.round(c.y));continue
   }
   c.x+=(near.x-c.x)*.12;c.y+=(near.y-28-c.y)*.12
  }
  if(c.t>1500)s.coins.splice(j,1)
 }
 if(!party.length&&s.p.some(p=>!p.away)){s.stage=2;s.st=0;emit(s,EV.fail)}
 else if(!s.act&&s.enc>=w.encs.length&&party.length&&party.every(p=>along(w,p.x,p.y)>w.exitU-70)&&s.lv<STAGES-1){s.stage=1;s.st=0;emit(s,EV.done)}
}
function foes(s:S,party:P[]){
 for(let j=s.foes.length-1;j>=0;j--){
  const f=s.foes[j]
  if(f.hp<=0){s.foes.splice(j,1);continue}
  if(f.hit>0)f.hit--
  if(f.born>0){f.born--;continue}
  // Frozen or dazed: it drifts where it was pushed and does nothing else.
  if(f.z>0){f.z--;if(f.slow>0)f.slow--;f.x=Math.max(f.a+10,Math.min(f.b-10,f.x+f.vx));f.vx*=.86;continue}
  f.t++
  // A road guard only goes for those on its own shelf of the mountain.
  let to:P|undefined,best=f.r?820:1e9
  for(const p of party){if(f.r&&Math.abs(p.y-f.gy)>380)continue;const d=dist(p.x,p.y-28,f.x,f.y);if(d<best){best=d;to=p}}
  const speed=stats[f.k][1]*(f.slow>0?.45:1)*(1+.12*s.heat)
  if(f.slow>0)f.slow--
  f.x+=f.vx;f.vx*=.86
  if(!to)continue
  const tx=to.x,ty=to.y-28,dx=tx-f.x,dy=ty-f.y,d=Math.max(1,best),ix=s.p.indexOf(to),gy=f.gy,side=Math.sign(dx)||1
  let bites=true
  if(f.k===REN){
   // Drifts close, pulls back to warn, then lunges in a straight line. It only bites during the lunge, and is open afterwards.
   bites=f.st===2
   if(f.st===0){
    const sway=Math.sin(f.t/26+f.e)*.4
    f.x+=dx/d*speed-dy/d*sway;f.y+=dy/d*speed+dx/d*sway;f.ax=dx/d;f.ay=dy/d
    if(d<175&&f.t>40){f.st=1;f.t=0}
   }else if(f.st===1){f.x-=f.ax*1.1;f.y-=f.ay*1.1;if(f.t>=24){f.st=2;f.t=0}}
   else if(f.st===2){f.x+=f.ax*7.4*(f.slow>0?.5:1);f.y+=f.ay*7.4*(f.slow>0?.5:1);if(f.t>26){f.st=3;f.t=0}}
   else if(f.t>36){f.st=0;f.t=0}
  }else if(f.k===WISP){
   // Flits close, stops dead and flares, then darts. The pause is the moment to swat it.
   bites=f.st===2
   if(f.st===0){
    const sway=Math.sin(f.t/9+f.e)*1.6
    f.x+=dx/d*speed-dy/d*sway;f.y+=dy/d*speed+dx/d*sway;f.ax=dx/d;f.ay=dy/d
    if(d<118&&f.t>30){f.st=1;f.t=0}
   }else if(f.st===1){if(f.t>=20){f.st=2;f.t=0}}
   else if(f.st===2){f.x+=f.ax*6.6*(f.slow>0?.5:1);f.y+=f.ay*6.6*(f.slow>0?.5:1);if(f.t>22){f.st=3;f.t=0}}
   else{f.y-=.8;if(f.t>26){f.st=0;f.t=0}}
  }else if(f.k===WORM){
   // Inches along the ground in pulls, rears up, then snaps forward in one short hop. It only bites in the snap, and lies stretched out afterwards.
   bites=f.st===2
   if(f.st===0){
    f.x+=side*speed*1.9*Math.max(0,Math.sin(f.t/7+f.e));f.ax=side;f.y+=(gy-10-f.y)*.3
    if(Math.abs(dx)<105&&Math.abs(to.y-gy)<70&&f.t>24){f.st=1;f.t=0}
   }else if(f.st===1){f.y+=(gy-10-f.y)*.3;if(f.t>=26){f.st=2;f.t=0}}
   else if(f.st===2){f.x+=f.ax*5.6*(f.slow>0?.5:1);f.y=gy-10-Math.sin(f.t/16*3.1416)*26;if(f.t>=16){f.st=3;f.t=0;f.y=gy-10}}
   else if(f.t>44){f.st=0;f.t=0}
  }else if(f.k===BRUTE||f.k===CAPTAIN){
   // Walks up, shakes to warn, charges in a straight line and ends with a blow that sends a wave along the ground.
   // The blow leaves it stuck and dazed for a moment.
   bites=f.st===2
   if(f.st===0){f.x+=side*speed;f.y+=(gy-52-f.y)*.08;f.ax=side;if(Math.abs(dx)<300&&f.t>60){f.st=1;f.t=0}}
   else if(f.st===1){if(f.t>=34){f.st=2;f.t=0}}
   else if(f.st===2){f.x+=f.ax*7.2*(f.slow>0?.6:1);if(f.t>36){f.st=3;f.t=0;quake(s,f.x,gy);emit(s,EV.crash,Math.round(f.x),gy)}}
   else if(f.t>(f.k===CAPTAIN?34:50)){f.st=0;f.t=0}
   if(f.k===CAPTAIN&&f.t%300===150&&s.foes.length<5+s.n)for(let q=0;q<2;q++)spawn(s,WISP,f.x+(q?90:-90),gy-60,f.a,f.b,gy,0)
  }else if(f.k===HOWL){
   bites=false
   const want=d<250?-1:d>390?1:0
   f.x+=dx/d*speed*want;f.y+=(ty-40-f.y)*.02+Math.sin(f.t/22+f.e)*.5;f.ax=side
   if(f.t%104===80)bolt(s,10,f.x,f.y,tx,ty,5)
   // Cornered, it blinks to the far side of whoever is on it.
   if(d<140&&f.t%60===30){f.x=Math.max(f.a+60,Math.min(f.b-60,tx+side*330));f.born=16}
  }else if(f.k===WARDEN){
   // Walks behind a shield that stops everything from the front, and turns slowly. Then the same four beats every time:
   // it plants its feet and raises the shield (3), rushes (1), and stands open with the shield down (2).
   // It cannot turn once the shield is up, so a roll through it leads straight to its back.
   bites=f.st===1
   if(f.st===0){
    if(f.t%46===0)f.ax=side
    f.x+=side*speed*(Math.abs(dx)>40?1:0)
    if(f.t>150&&Math.abs(dx)<240){f.st=3;f.t=0;f.ax=side}
    // Bumping into the shield shoves a champion back and costs nothing.
    if(d<radius(WARDEN)+22&&dx*f.ax>0&&!to.roll)to.vx=f.ax*6
   }else if(f.st===3){if(f.t>=36){f.st=1;f.t=0}}
   else if(f.st===1){f.x+=f.ax*8*(f.slow>0?.5:1);if(f.t>24){f.st=2;f.t=0}}
   else if(f.t>72){f.st=0;f.t=0}
   f.y+=(gy-34-f.y)*.08
  }else if(f.k===GNASH){
   // Rests, shakes, then curls up and rolls. Nothing cracks it while it rolls: jump it and strike while it lies dizzy.
   bites=f.st===2
   f.y+=(gy-28-f.y)*.2
   if(f.st===0){f.ax=side;if(f.t>80&&Math.abs(dx)<560){f.st=1;f.t=0}}
   else if(f.st===1){if(f.t>=30){f.st=2;f.t=0;f.ay=0}}
   else if(f.st===3){if(f.t>50){f.st=0;f.t=30}}
   else{
    f.x+=f.ax*6.4*(f.slow>0?.6:1)
    if(f.x<=f.a+34||f.x>=f.b-34){f.ax=-f.ax;f.ay++;f.x=Math.max(f.a+36,Math.min(f.b-36,f.x))}
    if(f.t>130||f.ay>=2){f.st=3;f.t=0}
   }
  }else if(f.k===BLOOM){
   // A flower that stays shut until it spits three thorns. Strike it while it is open.
   bites=false;f.ax=side
   if(f.st===0){if(f.t>95){f.st=1;f.t=0}}
   else if(f.st===1){if(f.t>=24){f.st=2;f.t=0;for(const a of [-.22,0,.22])bolt(s,12,f.x,f.y-20,tx,ty,6.2,a)}}
   else if(f.t>78){f.st=0;f.t=0}
  }else if(f.k===IMP){
   // Hops about and lobs coals that leave the ground burning.
   bites=false
   f.vy+=.62;f.y=Math.min(gy,f.y+f.vy);f.ax=side
   if(f.y>=gy){
    f.vy=0
    if(f.t%46===0){f.vy=-9;f.vx=(Math.abs(dx)<240?-side:Math.abs(dx)>380?side:0)*4.4}
   }
   if(f.t%105===70)s.shots.push(shot(14,f.x,f.y-44,Math.max(-7,Math.min(7,dx/52)),-8.3,150))
  }else if(f.k===BEG){
   // Circles overhead, then dives. It is after your coins, and flees with what it takes.
   bites=false
   if(f.st===0){
    const hx=tx+Math.sin(f.t/38+f.e)*230,hy=ty-215+Math.cos(f.t/23+f.e)*26
    f.x+=Math.max(-speed,Math.min(speed,(hx-f.x)*.06));f.y+=Math.max(-speed,Math.min(speed,(hy-f.y)*.06));f.ax=side
    if(f.t>130){f.st=1;f.t=0;f.ay=dy/d*7.4;f.ax=dx/d*7.4}
   }else if(f.st===1){
    f.x+=f.ax*(f.slow>0?.5:1);f.y+=f.ay*(f.slow>0?.5:1)
    if(d<radius(BEG)+18&&ix>=0&&!to.inv&&!to.roll){
     const take=Math.min(4,to.coins)
     if(take){for(const p of s.p)p.coins=Math.max(0,p.coins-take);f.c+=take;f.st=2;f.t=0;f.ax=-side;emit(s,EV.steal,ix,take)}
     else hurt(s,ix,f.x,BEG)
    }
    if(f.st===1&&(f.t>36||f.y>gy-20)){f.st=0;f.t=Math.floor(rnd(s)*60);f.e=rnd(s)*6.28}
   }else{f.x+=f.ax*3;f.y+=(gy-330-f.y)*.06;if(f.t>170){f.st=0;f.t=0}}
  }else if(f.k===TRAITOR){
   // Fights the way a champion does: keeps a distance, leaps, shoots in threes and sometimes rushes through.
   f.vy+=.62;f.y=Math.min(gy,f.y+f.vy);if(f.y>=gy)f.vy=0
   bites=f.st===1
   if(f.st===2){if(f.t>=28){f.st=1;f.t=0}}
   else if(f.st===1){f.x+=f.ax*9.5;if(f.t>26){f.st=3;f.t=0}}
   else if(f.st===3){if(f.t>38){f.st=0;f.t=0}}
   else{
    const want=Math.abs(dx)<230?-1:Math.abs(dx)>330?1:0
    f.x+=side*want*speed;f.ax=side
    if(f.t%95===60&&f.y>=gy)f.vy=-13
    if(f.t%64===35)for(const a of [-.2,0,.2])bolt(s,12,f.x,f.y-30,tx,ty,8,a)
    if(f.t>260){f.st=2;f.t=0}
   }
  }else if(f.k===KING)king(s,f,to)
  if(f.k!==KING)f.x=Math.max(f.a+10,Math.min(f.b-10,f.x))
  // Nothing that flies goes down through the ground it guards.
  if(f.k===REN||f.k===WISP||f.k===HOWL||f.k===BEG)f.y=Math.min(f.y,gy-radius(f.k)*.6)
  const touch=f.k===TRAITOR||f.k===IMP?dist(tx,ty,f.x,f.y-30):d
  if(bites&&!(f.k===KING&&f.st===2)&&touch<radius(f.k)*(f.k===KING?.8:1)+17&&ix>=0)hurt(s,ix,f.x,f.k)
 }
}
function king(s:S,f:Foe,to:P){
 const mid=(f.a+f.b)/2,gy=f.gy,tx=to.x,ty=to.y-28
 const fan=(count:number,v:number)=>{for(let q=0;q<count;q++)bolt(s,10,f.x,f.y+20,tx,ty,v,(q-(count-1)/2)*.22)}
 const call=(k:number,count:number)=>{if(s.foes.length<4+s.n)for(let q=0;q<count;q++)spawn(s,k,mid+(q%2?-1:1)*(260+q*40),gy-50,f.a,f.b,gy,0)}
 f.ax=Math.sign(tx-f.x)||1
 if(f.st===0||f.st===3){
  const hard=f.st===3
  f.x+=(mid+Math.sin(f.t/(hard?64:90))*400-f.x)*.05;f.y+=(gy-285+Math.sin(f.t/47)*40-f.y)*.05
  if(f.t%(hard?78:112)===60)fan(hard?7:5,hard?5.4:4.6)
  if(f.t%(hard?330:420)===200)call(hard?REN:WISP,2+(s.n>2?1:0))
  // His claws come down and the ground carries the blow both ways.
  if(f.t%(hard?200:310)===150){quake(s,f.x,gy);emit(s,EV.crash,Math.round(f.x),gy)}
  if(hard&&f.t%260===130)for(let q=0;q<4+s.n;q++)s.shots.push(shot(11,f.a+120+rnd(s)*(f.b-f.a-240),gy-640-q*40,0,3,260))
  if(!hard&&f.hp<=f.max/2){f.st=1;f.t=0;emit(s,EV.shield)}
 }else if(f.st===1){
  // The shield: nothing hurts him until the bell rings. Hold on.
  f.x+=(mid-f.x)*.04;f.y+=(gy-285-f.y)*.04
  if(f.t%52===26)s.shots.push(shot(11,tx+(rnd(s)-.5)*160,gy-660,0,3,260))
  if(f.t>540){f.st=2;f.t=0;emit(s,EV.bell);for(const p of s.p)if(alive(p))p.hp=Math.min(HEARTS,p.hp+1)}
 }else{
  f.y+=(gy-110-f.y)*.1
  if(f.t>300){f.st=3;f.t=0;emit(s,EV.stun)}
 }
}
function shots(s:S,w:World,solids:number[][]){
 for(let j=s.shots.length-1;j>=0;j--){
  const b=s.shots[j]
  b.x+=b.vx;b.y+=b.vy;b.t--
  if(b.k===4)b.vy+=.11
  if(b.k===0)b.vy+=.04
  if(b.k===11)b.vy=Math.min(b.vy+.25,11)
  if(b.k===14)b.vy+=.32
  if(b.k===3)b.y+=Math.sin(b.t/5)*1.2
  let gone=b.t<=0
  if(!gone&&b.o>=0){
   const r=(b.k===2?16:b.k===3?13:8)+b.big*8
   for(const f of s.foes){
    if(f.i===b.h||dist(f.x,f.y-(f.k===IMP||f.k===TRAITOR?28:0),b.x,b.y)>radius(f.k)+r)continue
    if(!damage(s,f,b.d,b.o,b.x-b.vx*4))continue
    if(b.k===3)f.slow=110
    b.h=f.i
    if(b.p-->0)continue
    gone=true;break
   }
   if(!gone&&strike(s,w,b.x,b.y,r,b.d)&&b.k!==2)gone=true
  }else if(!gone&&s.p.some(q=>alive(q)&&q.h===2&&q.abt>0&&dist(q.x,q.y-28,b.x,b.y)<DOME)){
   // Sol's dome: whatever is thrown at it goes out on its skin.
   emit(s,EV.clank,Math.round(b.x),Math.round(b.y),-1,-1);s.shots.splice(j,1);continue
  }else if(!gone){
   for(let i=0;i<s.p.length;i++){
    const p=s.p[i]
    if(alive(p)&&!p.inv&&!p.roll&&Math.abs(p.x-b.x)<20&&b.y>p.y-58&&b.y<p.y+4){hurt(s,i,b.x-b.vx,WHY.shot+b.k);gone=true;break}
   }
  }
  if(!gone)for(const [rx,ry,rw,rh] of solids)if(b.x>rx&&b.x<rx+rw&&b.y>ry&&b.y<ry+rh){gone=true;break}
  if(gone){
   // A coal bursts where it lands and the ground burns for a while.
   if(b.k===14){const fy=under(w,b.x,b.y-40);if(fy<9000){s.fires.push([Math.round(b.x),fy,115]);emit(s,EV.crash,Math.round(b.x),fy)}}
   s.shots.splice(j,1)
  }
 }
}
// What is kept when a campaign is saved between stages.
export function pack(s:S){return JSON.stringify({v:2,lv:s.lv,seed:s.seed,tr:s.tr,total:s.total,saved:s.saved,falls:s.falls,heat:s.heat,p:s.p.map(keep)})}
export function unpack(text:string):S|null{
 try{
  const v=JSON.parse(text)
  // A climb saved before the road was rebuilt does not fit the new stages.
  if(v.v!==2)return null
  const s=create(v.p.map((q:number[])=>q[0]),v.seed,Math.max(0,Math.min(STAGES-1,v.lv|0)))
  s.tr=v.tr;s.total=v.total|0;s.saved=v.saved|0;s.falls=v.falls|0;s.heat=Math.max(0,Math.min(1,Number(v.heat??.35)||0))
  s.p.forEach((p,j)=>{const q=v.p[j];p.hp=Math.max(1,Math.min(HEARTS,q[1]|0));p.coins=q[2]|0;p.kills=q[3]|0;p.sp=q[4]|0;p.pow=q[5]|0;p.quick=q[6]|0})
  enter(s);return s
 }catch{return null}
}

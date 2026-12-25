import {maps,scene,targets,pickups,matches,isMix,constellation,W,H,type Point,type Obj} from './maps.ts'
export const LEFT=1,RIGHT=2,JUMP=4,USE=8,DASH=16,WARD=32
export const colors=['#ff9852','#55eeff']
export const names=['Fire','Water']
export type Player={x:number,y:number,v:number,dx:number,face:number,ground:boolean,air:number,buffer:number,last:number,el:number,
 dash:number,spent:boolean,twice:boolean,ward:number,rest:number,down:number,support:number}
function spawn(pos:Point,i:number):Player{
 const [x,y]=pos
 return {x,y,v:0,dx:0,face:x>640?-1:1,ground:true,air:0,buffer:0,last:0,el:i,dash:0,spent:false,twice:false,ward:0,rest:0,down:0,support:-1}
}
export type Board={p:Player[],flags:Record<string,number>,rails:Record<number,number>,speed:Record<number,number>,swap:number,armed:boolean}
export const DROP=64
export type Bolt=[number,number,number,number,number]
export type State=Board&{seed:number,part:number,bolts:Bolt[],level:number,t:number,finish:number,winner:number,dead:number,attempt:number,checkpoint:Board|null,epoch:number,count:number}
export function create(level:number,epoch=1,part=0,seed=337):State{
 const m=scene({level,part}),s:State={p:m.start.map(spawn),level,part,seed,bolts:[],epoch,t:0,finish:0,winner:-1,dead:0,attempt:1,checkpoint:null,flags:{},rails:{},speed:{},swap:0,armed:true,count:m.race||m.arena?180:0}
 if(m.arena)s.flags={hp0:3,hp1:3,score0:0,score1:0,cd0:0,cd1:0,pick:0}
 if(m.puzzle)s.flags={A:0,B:0,charge:0,paired:0}
 if(level in constellation)s.flags.stars=constellation[level]
 m.items.forEach((o,j)=>{if(o.k==='cart'||o.k==='lift'){s.rails[j]=o.k==='lift'?o.y:o.x;s.speed[j]=0}})
 return s
}
export function restart(s:State,full=false){
 const cp=full?null:s.checkpoint
 Object.assign(s,create(s.level,s.epoch+1,full?0:s.part,full?(s.seed+869)%65536:s.seed),cp?structuredClone(cp):{},{checkpoint:cp,t:full?0:s.t,attempt:s.attempt+1})
}
export function active(s:Board,id:string){return !id||id.split('|').some(g=>g.split('+').every(k=>s.flags[k]>0))}
export const near=(p:Player,o:{x:number,y:number},distance=35)=>Math.abs(p.x-o.x)<distance&&Math.abs(p.y-o.y)<7&&p.ground
export function door(s:State,i:number){
 const m=scene(s),p=s.p[i],d=m.end[m.race?i:p.el]
 return !p.down&&near(p,{x:d[0],y:d[1]},32)&&active(s,m.needs)
}
const interactive=new Set(['lever','timer','mirror','swap','dial'])
export function device(s:State,i:number){
 const p=s.p[i]
 for(const o of scene(s).items)if(interactive.has(o.k)&&near(p,o,43))return o
}
export function enemy(o:Obj,t:number){
 const beat=((t+o.phase)%(o.k==='saw'?114:166))/(o.k==='saw'?114:166)
 return o.x+o.w*(1-Math.abs(beat*2-1))
}
export const isolated=(s:State,i:number,o:Obj)=>scene(s).race&&(i===0?o.y>344:o.y<=344)
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const approach=(x:number,target:number,d:number)=>x+clamp(target-x,-d,d)
function fall(s:State,i:number){
 const m=scene(s)
 if(m.arena){knockout(s,i);return}
 if(!m.race){s.dead=38;return}
 s.p[i].down=45
 m.items.forEach((o,j)=>{
  if(isolated(s,i,o))return
  if(o.id)s.flags[o.id]=0
  if(o.k==='cart'){s.rails[j]=o.x;s.speed[j]=0}
 })
}
function machinery(s:State){
 const m=scene(s)
 m.items.forEach((o,j)=>{
  if(o.k==='timer'&&s.flags[o.id]>0)s.flags[o.id]--
  if(o.k==='lift'){
   const prev=s.rails[j],on=s.p.some(p=>p.support===j&&!p.down&&(Math.abs(p.dx)<1||prev!==o.y))
   const destination=active(s,o.id)&&on?o.y-o.h:o.y
   s.rails[j]=approach(prev,destination,2.25)
   for(const p of s.p)if(p.support===j)p.y+=s.rails[j]-prev
  }
  if(o.k==='cart'){
   const old=s.rails[j]
   s.speed[j]=approach(s.speed[j],0,.25)
   s.rails[j]=clamp(old+s.speed[j],Math.min(o.x,o.w),Math.max(o.x,o.w))
   if(Math.abs(s.rails[j]-o.w)<12)s.rails[j]=o.w
   if(s.rails[j]===o.w||s.rails[j]===o.x)s.speed[j]=0
   for(const p of s.p)if(p.support===j)p.x+=s.rails[j]-old
  }
 })
}
function move(s:State,i:number,m:number){
 const map=scene(s),p=s.p[i]
 if(p.down){
  if(--p.down===0){
   s.p[i]=spawn(map.start[i],i)
   if(map.arena){s.p[i].ward=65;s.p[i].rest=90;s.flags['hp'+i]=3}
  }
  return
 }
 const fresh=m&~p.last,dir=+(!!(m&RIGHT))-(+(!!(m&LEFT)))
 if((fresh&DROP)&&p.ground&&p.y<(map.race?map.start[i][1]:600)){
  p.y+=3;p.ground=false;p.support=-1;p.air=7;p.v=2
 }
 if(p.rest)p.rest--
 if(p.ward)p.ward--
 if(map.gear>=3&&(fresh&WARD)&&!p.rest){p.ward=49;p.rest=166}
 if(!p.dash){
  if(dir)p.face=dir
  p.dx=approach(p.dx,dir*4,p.ground?.75:dir?.5:.25)
 }
 if(fresh&JUMP)p.buffer=7
 if(p.buffer&&!p.dash&&(p.air<=5||(map.gear>=2&&!p.twice&&(fresh&JUMP)))){
  if(p.air>5)p.twice=true
  s.flags['spring'+i]=0
  p.v=-9.75;p.air=7;p.ground=false;p.support=-1;p.buffer=0
 }
 if(p.buffer)p.buffer--
 if(map.gear>=1&&(fresh&DASH)&&!p.spent&&!p.dash){
  p.dash=11;p.spent=true;p.v=0
 }
 if(!p.dash&&!(m&JUMP)&&p.v< -4&&!s.flags['spring'+i])p.v=-4
 if(p.v>=0&&s.flags['spring'+i])s.flags['spring'+i]=0
 const dashing=!!p.dash
 let x=p.x+(dashing?p.face*10:p.dx)
 if(dashing)p.dash--
 for(const o of map.items)if(o.k==='wind'&&p.x>o.x&&p.x<o.x+o.w&&p.y<o.y&&p.y>o.y-180&&!dashing)x+=o.h*7
 x=clamp(x,12,W-12)
 // Resolve the leading edge before the vertical sweep. One-way ledges allow ascent.
 map.items.forEach((o,j)=>{
  if(isolated(s,i,o))return
  if(o.k==='gate'&&!active(s,o.id)&&p.y>o.y-o.h&&p.y-35<o.y){
   const side=p.x<o.x?-1:1
   if((x-o.x)*side<18){x=o.x+18*side;p.dx=p.dash=0}
  }
  if(o.k==='cart'&&p.y>o.y-40&&p.y-35<o.y){
   const cx=s.rails[j],side=p.x<cx?-1:1
   if((x-cx)*side<31){
    if(p.ground&&dir===-side)s.speed[j]=approach(s.speed[j],dir*2.75,.875)
    x=cx+31*side;p.dx=p.dash=0
   }
  }
 })
 p.x=x
 if(!dashing)p.v=Math.min(13,p.v+.5)
 let y=p.y+p.v,support=-1
 if(map.race&&i===1&&y<382){y=382;p.v=0}
 if(y<38){y=38;p.v=0}
 map.items.forEach((o,j)=>{
  if(isolated(s,i,o)||(o.k!=='rock'&&o.k!=='lift'&&o.k!=='cart'))return
  const left=o.k==='cart'?s.rails[j]-20:o.x,width=o.k==='cart'?40:o.w
  const surface=o.k==='lift'?s.rails[j]:o.k==='cart'?o.y-40:o.y
  if(p.v>=0&&p.y<=surface&&y>=surface&&x>left-8&&x<left+width+8){
   y=surface;support=j
  }
 })
 p.y=y;p.support=support;p.ground=support>=0
 if(p.ground){
  p.v=0;p.air=0;p.twice=false
  if(!dashing)p.spent=false
 }else p.air++
 if(p.y>H+24||(map.race&&p.y>351+i*344)){fall(s,i);return}
 for(const o of map.items){
  if(isolated(s,i,o))continue
  const dx=Math.abs(x-o.x),dy=o.y-p.y
  if(o.k==='spring'&&near(p,o,25)){
   p.v=-14;p.ground=false;p.support=-1;p.air=7;s.flags['spring'+i]=1
  }
  if((o.k==='seal'||o.k==='shard')&&dx<22&&dy>=-44&&dy<=5){
   s.flags[o.k==='seal'?'gem'+o.x+'_'+o.y:o.id]=1
  }
  const over=x>o.x-8&&x<o.x+o.w+8
  const hit=(o.k==='thorn'&&over&&dy>=-28&&dy<18)||
    ((o.k==='ember'||o.k==='rain')&&over&&dy===0&&(o.k==='ember'?0:1)!==p.el)||
    (!p.ward&&((o.k==='blade'&&over&&dy>=-6&&dy<39&&bladeAt(s,o).hot)||
    (o.k==='beam'&&dx<14&&dy<o.h&&dy>=-32)||
    (o.k==='crab'&&Math.abs(x-enemy(o,s.t))<26&&dy<28&&dy>=-34)||
    (o.k==='saw'&&Math.abs(x-enemy(o,s.t))<28&&dy<17&&dy>=-50)))
  if(hit){fall(s,i);return}
 }
}
export function seals(s:State){return Object.keys(s.flags).filter(k=>k.startsWith('gem')&&s.flags[k]).length}
function circuits(s:State,masks:number[]){
 const map=scene(s)
 map.items.forEach((o,j)=>{
  if(o.k==='plate')s.flags[o.id]=+s.p.some(p=>near(p,o,32))
  if(o.k==='cart')s.flags[o.id]=+(s.rails[j]===o.w)
 })
 let shrine:Obj|undefined,used:Obj|undefined,both=false
 for(let i=0;i<2;i++){
  const p=s.p[i],o=device(s,i),held=masks[i]&USE
  if(o&&!p.down&&held){
   if(o.k==='swap'){both=!!shrine&&shrine!==o;shrine=o}
   if(!(p.last&USE)&&used!==o){
    if(o.k==='dial'&&map.puzzle&&map.puzzle!=='sync'&&!s.flags.paired)
     s.flags[o.id]=(s.flags[o.id]+1)%(isMix(map.puzzle)?3:10)
    if(o.k==='lever')s.flags[o.id]=1
    if(o.k==='mirror'){
     s.flags[o.id]=+!s.flags[o.id]
     if(o.w){s.flags.stars^=o.w;s.flags.aligned=+(s.flags.stars===15)}
    }
    if(o.k==='timer')s.flags[o.id]=o.h
    used=o
   }
  }
  p.last=masks[i]
 }
 if(map.puzzle&&!s.flags.paired){
  const a=device(s,0),b=device(s,1)
  const together=a?.k==='dial'&&b?.k==='dial'&&a!==b
  const sync=map.puzzle==='sync'
  const valid=matches(map.puzzle,s.flags.A,s.flags.B)
  s.flags.charge=together&&valid&&(!sync||masks.every(v=>v&USE))?s.flags.charge+1:0
  if(s.flags.charge>=(sync?90:24))s.flags.paired=1
 }
 if(!masks.some(m=>m&USE))s.armed=true
 s.swap=s.armed&&both?s.swap+1:0
 if(s.swap===18){
  for(const p of s.p)p.el=1-p.el
  s.flags.swap=+(s.p[0].el===1)
  s.armed=false;s.swap=0
  if(s.flags.swap){
   const {p,flags,rails,speed}=s
   s.checkpoint=structuredClone({p,flags,rails,speed,swap:0,armed:false})
  }
 }
}
export function tick(s:State,inputs:number[]){
 if(s.finish>=30)return
 if(s.count){s.count--;return}
 s.t++
 if(s.dead){if(--s.dead===0)restart(s);return}
 const room=scene(s)
 machinery(s)
 move(s,0,inputs[0]);move(s,1,inputs[1])
 if(s.dead)return
 if(room.arena){fight(s,inputs);return}
 circuits(s,inputs)
 const a=door(s,0),b=door(s,1)
 if(room.race){
  const finish=(i:number,at:boolean)=>{
   if(!at)return false
   const lap='lap'+i
   s.flags[lap]=(s.flags[lap]||0)+1
   if(s.flags[lap]>=(room.laps||1))return true
   fall(s,i)
   s.p[i]=spawn(room.start[i],i)
   return false
  }
  const first=finish(0,a),second=finish(1,b)
  if(first||second){s.finish=30;s.winner=first&&second?2:first?0:1}
 }else{
  s.finish=a&&b?s.finish+1:0
  if(s.finish===30&&s.part+1<(maps[s.level].legs?.length||1)){
   const {level,part,t,attempt,seed,epoch}=s
   Object.assign(s,create(level,epoch+1,part+1,seed),{t,attempt})
  }
 }
}


// Each blade has its own timing stream. Both clients receive the same server seed.
// The shimmer lasts 48 ticks before the blade can hurt a player.
export function bladeAt(s:State,o:Obj){
 const base=s.seed+(s.part+1)*1009+o.x*73+o.y*17
 const cycle=222,offset=(s.t+base%cycle)%cycle
 let mix=Math.imul(base+Math.floor((s.t+base%cycle)/cycle),0x45d9f3b)
 mix=Math.imul(mix^(mix>>>16),0x45d9f3b)
 const phase=offset-((mix>>>0)%123)
 return {hot:phase>=48&&phase<85,warning:phase>=0&&phase<48,phase}
}
function knockout(s:State,i:number){
 const p=s.p[i]
 if(p.down)return
 p.down=67;p.support=-1;s.flags['hp'+i]=0
 if(scene(s).arena==='duel')s.flags['score'+(1-i)]++
}
function fight(s:State,keys:number[]){
 const m=scene(s),mode=m.arena!,f=s.flags
 for(let i=0;i<2;i++){
  const p=s.p[i],target=s.p[1-i],cd='cd'+i
  p.last=keys[i]
  if(f[cd])f[cd]--
  if(!(keys[i]&USE)||p.down||f[cd])continue
  const dx=target.x-p.x,dy=target.y-p.y
  // Directional aim assist only locks in front. A jump after firing can dodge.
  const lock=!target.down&&dx*p.face>=0&&Math.abs(dy)<=Math.abs(dx)*1.3+50
  const len=Math.hypot(dx,dy)||1
  const vx=lock&&dx!==0?dx/len:p.face,vy=lock&&dx!==0?dy/len:0
  s.bolts.push([i,p.x,p.y-22,Math.round(15*vx*100)/100,Math.round(15*vy*100)/100])
  f[cd]=22
  if(p.ward)p.ward=0
 }
 for(let j=s.bolts.length-1;j>=0;j--){
  const b=s.bolts[j],other=1-b[0],p=s.p[other]
  b[1]+=b[3];b[2]+=b[4]
  const x=b[1],y=b[2]
  if(x<0||x>W||y<0||y>H||m.items.some(o=>o.k==='cover'&&Math.abs(o.x-x)<12&&y>o.y-o.h&&y<o.y)){
   s.bolts.splice(j,1);continue
  }
  if(p.down||Math.abs(x-p.x)>18||Math.abs(y-p.y+23)>25)continue
  s.bolts.splice(j,1)
  if(!p.ward){
   p.dx+=Math.sign(b[3])*3
   f['hit'+other]=s.t
   if(--f['hp'+other]===0)knockout(s,other)
  }
 }
 if(mode==='crown'){
  const owns=s.p.map(p=>!p.down&&p.ground&&p.y===373&&Math.abs(p.x-640)<146)
  if(owns[0]!==owns[1])f['score'+(owns[0]?0:1)]++
 }
 if(mode==='rush'){
  const [x,y]=pickups[f.pick],touch=s.p.map(p=>!p.down&&Math.abs(p.x-x)<30&&Math.abs(p.y-y-30)<39)
  if(touch[0]||touch[1]){
   if(touch[0])f.score0++
   if(touch[1])f.score1++
   f.pick=(f.pick+1)%pickups.length
  }
 }
 if(Math.max(f.score0,f.score1)>=targets[mode]||s.t>=7200){
  s.finish=30;s.winner=f.score0===f.score1?2:f.score0>f.score1?0:1
 }
}


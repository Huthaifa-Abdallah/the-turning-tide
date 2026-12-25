import {scene,targets,pickups,W,H} from '../maps.ts'
import {USE,type State} from '../sim.ts'

export function knockout(s:State,i:number){
 const p=s.p[i]
 if(p.down)return
 p.down=67;p.support=-1;s.flags['hp'+i]=0
 if(scene(s).arena==='duel')s.flags['score'+(1-i)]++
}
export function fight(s:State,keys:number[]){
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


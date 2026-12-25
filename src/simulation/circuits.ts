import {scene,matches,isMix,type Obj} from '../maps.ts'
import {USE,device,near,type State} from '../sim.ts'

export function circuits(s:State,masks:number[]){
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

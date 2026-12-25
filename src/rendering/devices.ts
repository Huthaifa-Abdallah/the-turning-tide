import {scene,isMix,pigments,pigmentInk,type Obj} from '../maps.ts'
import {active,bladeAt,type State} from '../sim.ts'
import {c,gold,dark,teal,pi,box,line,ring,shine,gem,text,badge} from './primitives.ts'

export function device(o:Obj,i:number,s:State,t:number){
 const x=o.k==='cart'?s.rails[i]:o.x,y=o.y,k=o.k
 const on=active(s,o.id),color=on?teal:gold
 
 if(k==='cover'){
  const top=y-o.h
  shine(x,y-o.h/2,76,'#c681ff6f')
  box(x-12,top,24,o.h,'#2e1252')
  for(let j=0;j<o.h-12;j+=15)gem(x,top+j+8,5,'#d799ff')
  for(const n of [-12,10])box(x+n,top,3,o.h,'#efbaff')
  for(const z of [top,y-6])box(x-15,z,30,6,'#bf74ff')
 }
 if(k==='dial'){
  const p=scene(s).puzzle!,v=s.flags[o.id],loaded=s.flags.paired,ink=loaded?teal:isMix(p)?pigmentInk[v]:gold
  shine(x,y-24,64,ink+'69');box(x-36,y-5,72,8,ink)
  ring(x,y-30,26,ink,3);gem(x,y-30,13,ink);gem(x,y-30,9,dark)
  text(x,y-31,o.id,ink,16)
  if(!loaded&&p!=='sync')badge(x,y-114,o.id+'  '+(isMix(p)?pigments[v]:String(v)),ink)
 }
 if(k==='blade'){
  const {hot,warning,phase}=bladeAt(s,o),w=o.w
  box(x,y-3,w,9,dark)
  for(let j=0;j<w-9;j+=12){
   box(x+j,y-2,9,3,warning||hot?'#ff637b':'#b992af')
   if(hot)for(let k=0;k<5;k++)box(x+j+k,y-8*(k+1),11-2*k,8,k>2?'#fff1f3':'#ff4366')
  }
  if(hot||warning)shine(x+w/2,y-12,62,'#ff265880')
  if(warning){box(x,y-8,w*phase/48,5,'#ffce65');badge(x+w/2,y-30,'!','#ffad97')}
 }
 if(k==='thorn'){
  shine(x+o.w/2,y,64,'#da49ff77')
  for(let j=0;j<o.w-5;j+=16){
   for(let z=0;z<8;z++)box(x+j+z,y-3-z*2,16-z*2,3,z<4?'#9e40ca':'#f2a1ff')
  }
  box(x,y,o.w,5,'#c35cf2')
 }

 if(k==='seal'&&!s.flags['gem'+x+'_'+y]){
  const a=y+Math.sin(t*3)*4
  shine(x,a,35,'#ffca388a');gem(x,a,9,'#fff89b');gem(x,a,6,'#b47324');gem(x,a,3,'#fffcd6')
 }
 if(k==='gate'){
  for(const d of [-1,1]){
   box(x+d*10-3,y-o.h,6,o.h,'#142132');box(x+d*10,y-o.h,2,o.h,'#677787')
  }
  box(x-23,y-o.h-11,46,15,'#b49059');box(x-18,y-o.h-7,36,8,'#645444')
  if(!on){
   for(let z=0;z<o.h-8;z+=16){
    box(x-11,y-o.h+z,22,15,'#6f3d35');box(x-9,y-o.h+2+z,18,9,'#c57949')
   }
   line(x,y-o.h,x,y,'#ffb76c',3)
  }else{
   box(x-14,y-3,28,3,teal)
   if(s.flags[o.id]>1)ring(x,y-100,14,teal,4,s.flags[o.id]/o.h)
  }
 }
 if(k==='plate'||k==='cart'){
  const a=k==='plate'?x:o.w
  box(a-33,y-5,66,7,'#946441');box(a-32,y-(on?4:9),64,5,color)
  if(k!=='plate'){
   box(o.x-20,y-3,o.w+20-o.x,3,'#d2b675')
   box(x-22,y-40,44,36,'#543e34');box(x-19,y-37,38,30,'#b78242')
   for(const d of [-12,12]){box(x+d-5,y-7,10,8,dark);ring(x+d,y-5,4,gold)}
   if(k==='cart')gem(x,y-22,8,'#593f30')
  }
 }
 if(k==='lift'){
  const h=s.rails[i]
  for(const a of [x+20,x+o.w-20]){
   line(a,y+30,a,y-o.h,'#1e2c40',7)
   for(let j=0;j<o.h;j+=12)box(a-3,y-j,6,4,'#ae8f58')
  }
  box(x,h,o.w,17,'#845733');box(x,h,o.w,5,color)
  for(let j=0;j<o.w;j+=26)box(x+j,h+6,12,9,'#d6ab68')
  text(x+o.w/2,h+30,'▲',color,17)
 }
 if(k==='swap'){
  shine(x,y-35,82,'#a790ff78')
  ring(x,y-42,39,'#c6a3fa',3);ring(x,y-42,44,'#7864b3')
  ring(x,y-42,45,'#fffdda',5,s.swap/18)
  text(x,y-44,'⇄','#fff2ff',34);box(x-43,y-4,86,6,'#ddbeff')
 }
 if(k==='lever'||k==='timer'){
  box(x-18,y-12,36,12,'#d39d4e');line(x,y-12,x+(on?17:-17),y-48,'#f6db92',6)
  gem(x+(on?17:-17),y-48,8,color)
  if(k==='timer'){ring(x,y-79,15,'#fff6cf');ring(x,y-79,12,teal,4,s.flags[o.id]/o.h||0)}
 }
 if(k==='mirror'){
  if(o.w){
   box(x-26,y-92,52,18,dark)
   for(let bit=0;bit<4;bit++)gem(x-18+bit*12,y-83,3.5,o.w&(1<<bit)?gold:'#445678')
  }
  const z=y-42,a=Math.max(15,o.x-88),b=o.x,up=on
  box(a-9,z-12,18,24,'#c69354')
  for(const w of [9,3]){
   const beam=w>4?'#ffe76270':'#fffcc0'
   line(a,z,x,z,beam,w);line(x,z,x,up?y-125:y,beam,w)
  }
  ring(x,z,22,'#a6824d',6);line(x-16,z+(up?16:-16),x+16,z+(up?-16:16),'#93faff',6)
  gem(b,y-127,13,'#896433');gem(b,y-127,9,color)
  if(on)shine(b,y-127,35,'#88fff4b0')
 }
}

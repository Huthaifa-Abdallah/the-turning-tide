import {displayName,literal} from './i18n/index.ts'
import * as chapel from './rendering/belfry.ts'
import {device} from './rendering/devices.ts'
import {courier} from './rendering/courier.ts'
import {c,setContext,gold,dark,teal,pi,box,line,ring,shine,gem,text,badge} from './rendering/primitives.ts'
import {belfry,scene,puzzleTitle,pigments,pigmentInk,isMix,pickups,W,H,type Obj,type Profile} from './maps.ts'
import {bladeAt,colors,door,device as focused,enemy,active,type State,type Player} from './sim.ts'
const canvas=document.querySelector<HTMLCanvasElement>('#game canvas')!
const screen=canvas.getContext('2d',{alpha:false})!
const cache=document.createElement('canvas')
cache.width=W;cache.height=H
let cached=''
setContext(screen)
const eclipse=new Image();eclipse.src='/eclipse.png'
const bg=new Image();bg.src='/temple.png'
const atlas=new Image();atlas.src='/realms.png'
function masonry(x:number,y:number,w:number,h:number){
 if(w<=0)return
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 box(x,y,w,h,'#071324')
 for(let j=0;j<h;j+=24){
  for(let i=-((j/24)%2)*23;i<w;i+=54){
   const shade=['#182b42','#20334a','#162a43','#202e42'][Math.abs(i+j*3)%4]
   box(x+i+1,y+j+2,51,21,shade);box(x+i+2,y+j+2,49,2,'#354b60')
   box(x+i+3,y+j+18,45,4,'#101e32')
   box(x+i+8,y+j+7,10,3,'#273c54')
  }
 }
 const fade=c.createLinearGradient(0,y,0,y+h)
 fade.addColorStop(0,'#060e2200');fade.addColorStop(1,'#040719e8')
 c.fillStyle=fade;c.fillRect(x,y,w,h)
 box(x,y,w,9,'#334d54');box(x,y,w,3,'#a4c6a2')
 for(let j=2;j<w;j+=39){
  box(x+j,y+1,19,4,'#688e76');box(x+j+3,y+5,7,6,'#4b7863')
  if(j%5<2)box(x+j+4,y+11,3,5,'#366350')
 }
 c.restore()
}
function arch(x:number,y:number,col:string,open:boolean,charge:number,el:number){
 c.save();c.translate(x,y)
 c.beginPath();c.moveTo(-34,0);c.lineTo(-34,-62);c.arc(0,-62,34,pi,2*pi);c.lineTo(34,0)
 c.fillStyle=dark;c.fill();c.strokeStyle='#112035';c.lineWidth=16;c.stroke()
 c.strokeStyle='#a98a5b';c.lineWidth=8;c.stroke();c.strokeStyle='#463e3e';c.lineWidth=5;c.stroke()
 c.strokeStyle=col;c.lineWidth=2;c.stroke()
 shine(0,-42,open?87:54,col+(open?'ce':'5a'))
 for(const a of [-1,1]){
  box(a*34-9,-8,18,9,'#bfa374');box(a*34-8,-69,16,8,'#d5b779')
 }
 gem(0,-97,10,'#583926');gem(0,-97,7,col)
 text(0,-51,el?'◌':'△',col,31)
 if(charge)ring(0,-51,25,'#fff4c6',3,charge/30)
 c.restore()
}
function liquid(o:Obj,y:number,t:number){
 const {x,w}=o,a=o.k==='ember'
 const col=colors[a?0:1]
 const g=c.createLinearGradient(0,y-11,0,y+47)
 g.addColorStop(0,col);g.addColorStop(.3,a?'#f43617':'#009fda');g.addColorStop(1,a?'#641926':'#103576')
 c.fillStyle=g;c.fillRect(x,y-2,w,43)
 for(let j=0;j<w;j+=5){
  const z=Math.sin(j/14+t*3)*2
  box(x+j,y-4+z,Math.min(5,w-j),5,a?'#fff2a1':'#ceffff')
  if(j%30===0){
   shine(x+j,y,52,col+'4a')
   box(x+j,y-6-((j*17+t*22)%37),3,4,col)
   box(x+j,y+14+z*2,13,3,col)
  }
 }
 text(x+w/2,y+18,a?'△':'◌','#ffffff',20)
}
export type Ping={x:number,y:number,seat:number,at:number}
export function draw(s:State,seat:number,online:boolean,ping:Ping|null,now:number,profiles:Profile[],opt:{motion:boolean,contrast:boolean,labels:boolean},solo=false){
 const t=opt.motion?now/1000:0,m=scene(s)
 const biome=m.race?(s.level-12)%3:m.puzzle?(s.part+s.level)%3:m.zone
 const accent=m.race?['#ffdf80','#ffad8c','#a2f8ff'][biome]:['#82edc7','#ffc281','#b5c7ff','#f2a7ff','#ffda7c','#84ffdc','#80ebff'][m.zone]
 const art=m===belfry?chapel.backdrop():null
 const key=[art?.complete&&art.naturalWidth,s.level,s.part,opt.contrast,atlas.naturalWidth,bg.naturalWidth,eclipse.naturalWidth].join('/')
 if(key!==cached){
 cached=key;setContext(cache.getContext('2d')!)
 box(0,0,W,H,dark)
 if(art?.complete&&art.naturalWidth)c.drawImage(art,0,0,W,H)
 else if(eclipse.naturalWidth&&(m.arena||s.level===18||m.puzzle&&biome===0))c.drawImage(eclipse,0,0,W,H)
 else if(atlas.naturalWidth&&biome!==0){
  const h=atlas.naturalHeight/2
  if(biome===3){c.save();c.translate(W,0);c.scale(-1,1)}
  c.drawImage(atlas,0,biome===1?0:h,atlas.naturalWidth,h,W*-0.01,0,W*1.02,H)
  if(biome===3)c.restore()
 }else if(bg.naturalWidth)c.drawImage(bg,0,0,W,H)
 if(art)box(0,0,W,H,'#03092445')
 else box(0,0,W,H,['#06142895','#321023a8','#12173aa1','#390c3eb7','#041a3177','#0b112d88','#080e256b'][m.zone])
 if(opt.contrast)box(0,0,W,H,'#01051ca8')
 if(m.race){
  for(const y of [0,345]){
   box(0,y,W,344,y?'#00335f36':'#75221836')
   for(let x=115;x<1100;x+=236){
    for(let i=0;i<3;i++){
     const l=x+i*16
     line(l,y+114,l+15,y+129,accent+'59',6);line(l,y+144,l+15,y+129,accent+'59',6)
    }
   }
  }
 }
 if(m.race){box(0,343,W,4,gold);box(0,348,W,2,dark)}
 for(const o of m.items)if(o.k==='rock'){
  if(art){chapel.ledge(o,opt.contrast);continue}
  masonry(o.x,o.y,o.w,36)
  if(m.zone>=4){
   box(o.x,o.y+6,o.w,23,'#0c1429dd')
   for(let x=o.x+10;x<o.x+o.w-24;x+=53){
    box(x,o.y+14,21,3,accent+'77');box(x+23,o.y+14,3,3,accent)
   }
   box(o.x,o.y+30,o.w,2,accent+'99')
  }
  box(o.x,o.y,o.w,opt.contrast?5:2,accent)
  for(const edge of [o.x,o.x+o.w-5]){box(edge,o.y,5,12,'#bd9a5b');box(edge,o.y,5,4,gold)}
 }
 setContext(screen)
 }
 c.drawImage(cache,0,0)
 if(opt.motion&&biome===1){
  for(const x of [110,640,1170]){
   c.save();c.translate(x,328);c.rotate(t/9)
   for(let j=0;j<18;j++){c.rotate(pi/9);box(-12,99,24,25,'#edb78223')}
   ring(0,0,94,'#ffc27030',12);ring(0,0,65,'#ffc27030',3);c.restore()
  }
 }
 if(m.zone===2||m.zone===3){
  for(let a=0;a<3;a++)ring(640,400,240+a*38,'#d1a5ff44',2)
 }
 if(art)chapel.atmosphere(t)
 else if(opt.motion)for(let n=0;n<42;n++)box((n*67+t*9)%W,H-((t*13+n*59)%H),2,2,n%2?gold:accent)
 m.end.forEach(([x,y],i)=>{
  if(art)return chapel.portal(x,y,i,s)
  arch(x,y,colors[i],door(s,m.race?i:s.p[0].el===i?0:1),s.finish,i)
  if(!active(s,m.needs)){
   box(x-11,y-32,22,15,dark);ring(x,y-34,6,gold,3);box(x-9,y-32,18,14,gold);box(x-2,y-28,4,7,dark)
  }
  if(m.race)for(let j=0;j<7;j++)for(let k=0;k<2;k++)box(x-42+k*9,y-98+j*9,9,9,(k+j)%2?dark:'#fff')
 })
 if(!art)for(const o of m.items)if(o.k==='ember'||o.k==='rain')liquid(o,o.y,t)
 m.items.forEach((o,j)=>{
  if(art)return chapel.relic(o,s,t)
  if(o.k==='ember'||o.k==='rain')return
  device(o,j,s,t)
  const {x,y,k}=o
  if(k==='wind'){
   for(let n=0;n<18;n++)box(x+o.w-((n*37+t*140)%o.w),y-(n*81)%167,20,3,'#aeecfaa5')
  }
  if(k==='crab'){
   const a=enemy(o,s.t)
   shine(a,y-16,40,'#ff396d99')
   for(const d of [-1,1]){
    box(a+d*18-5,y-18,10,6,'#d33766')
    box(a+d*22-5,y-26,11,11,'#fb5a73')
    box(a+d*22-2,y-26,4,5,dark)
    for(const l of [7,13])box(a+d*l-2,y-8,5,7+Math.sin(t*18+l)*2,'#ff6471')
   }
   box(a-15,y-24,30,16,'#9d1747');box(a-11,y-29,22,6,'#ff7378')
   for(const d of [-1,1]){box(a+6*d-3,y-20,7,5,gold);box(a+6*d,y-20,3,5,dark)}
  }
  if(k==='saw'){
   line(x,y,x+o.w,y,'#aa708b',3)
   c.save();c.translate(enemy(o,s.t),y);c.rotate(t*5)
   for(let l=0;l<8;l++){c.rotate(pi/4);gem(0,14,5,'#ffb6c3')}
   ring(0,0,12,'#e74967',9);gem(0,0,6,dark);gem(0,0,3,gold);c.restore()
  }
  if(k==='beam'){
   line(x,y,x,y-o.h,'#f3186c55',18);line(x,y,x,y-o.h,'#fb215a',8);line(x,y,x,y-o.h,'#fff3d1',3)
   for(const a of [y,y-o.h]){box(x-14,a-6,28,12,'#8e274d');gem(x,a,7,'#ff79a8')}
  }
  if(k==='shard'&&!s.flags[o.id]){
   shine(x,y,43,'#8fffff98');ring(x,y-10,10,teal,5);box(x-2,y,5,20,teal);box(x,y+11,10,5,teal)
  }
  if(k==='spring'){
   for(let a=0;a<4;a++)box(x-16+a%2*5,y-a*5,30,3,'#c6c8ea')
   box(x-25,y-19,50,6,teal);text(x,y-34,'⇈',teal,20)
  }
 })
 if(m.arena){
  if(m.arena==='crown'){
   box(494,306,292,67,'#ffcf5b30');box(494,368,292,6,gold)
   for(const x of [494,786]){line(x,313,x,371,gold,3);gem(x,312,6,gold)}
   shine(640,294,59,'#ffcd5996')
   for(let i=-2;i<=2;i++)box(636+i*8,281+(i%2?7:0),8,i%2?12:19,gold)
   box(620,303,40,4,gold)
  }else if(m.arena==='rush'){
   const [x,y]=pickups[s.flags.pick]
   shine(x,y,69,'#ffd653bf');ring(x,y,27,gold,2);gem(x,y,15,gold);gem(x,y,10,'#b97317');gem(x,y,6,'#fffadb')
  }
  for(const [owner,x,y,dx,dy] of s.bolts){
   const ink=colors[owner]
   line(x,y,x-dx*3,y-dy*3,ink+'44',15);line(x,y,x-dx*2.5,y-dy*2.5,ink,7)
   line(x,y,x-dx*2,y-dy*2,'#fffcef',3);shine(x,y,23,ink+'bc')
  }
  const caption={duel:'LASER DUEL   /   5 KO',rush:'SHARD RUSH   /   7 SHARDS',crown:'CROWN CONTROL   /   15 SEC'}[m.arena]
  box(396,14,488,48,'#060f24ef');box(396,61,488,2,gold)
  text(640,38,caption,gold,17)
  for(let i=0;i<2;i++){
   const score=s.flags['score'+i]
   text(451+378*i,38,m.arena==='crown'?(score/60).toFixed(1):String(score),colors[i],28)
  }
 }
 if(m.puzzle){
  const p=m.puzzle
  box(439,10,402,46,'#071126f4')
  text(640,32,s.flags.paired?'Archways open':puzzleTitle[p],s.flags.paired?teal:gold,21)
  box(439,55,402,4,'#536581');box(439,55,402*s.flags.charge/(p==='sync'?90:24),4,teal)
 }
 for(const [i,p] of s.p.entries()){
  if(p.down){badge(m.arena?m.start[i][0]:90,m.arena?605:i?560:216,'Respawning',colors[i]);continue}
  if(art)chapel.spirit(p,i,profiles[i].skin,t,s.dead)
  else courier(p,i,t,p.face,s.dead,profiles[i].skin)
  if(m.arena){
   if(s.t-s.flags['hit'+i]<8)ring(p.x,p.y-24,30,'#fff0f4',5)
   box(p.x-26,p.y-86,52,10,dark)
   for(let h=0;h<3;h++)box(p.x-24+h*17,p.y-84,14,6,s.flags['hp'+i]>h?colors[i]:'#435271')
   box(p.x+13*p.face-7,p.y-25,14,9,dark);box(p.x+18*p.face-5,p.y-23,10,4,colors[i])
  }
  const use=m.arena?undefined:focused(s,i),mine=!(online||solo)||seat===i
  const action=use&&mine?(use.k==='swap'||(use.k==='dial'&&m.puzzle==='sync')?'Hold ':'')+(online||solo||!i?'E':'↓'):''
  if(solo&&mine){
   box(p.x-18,p.y+2,36,4,teal)
   for(let n=0;n<5;n++)box(p.x-9+n*2,p.y-86+n*2,18-n*4,2,teal)
  }
  if(action||opt.labels){
   const title=action||literal(displayName(profiles[i].name))+(online&&mine?' •':'')
   const other=s.p[1-i],overlap=i===1&&Math.abs(p.x-other.x)<118&&Math.abs(p.y-other.y)<30
   const y=Math.max(16,p.y-(m.arena?108:solo&&mine?104:92)-(overlap?32:0)),x=Math.max(88,Math.min(1192,p.x))
   badge(x,y-(use?.k==='mirror'&&use.w?29:0),title,colors[p.el])
   if(p.rest&&m.gear===3)box(x-20,y+14,40*(1-p.rest/166),3,teal)
  }
 }
 if(s.flags.stars!==undefined){
  const cy=s.level===11?400:47
  box(546,cy-22,188,44,'#030c20ec')
  line(546,cy-23,734,cy-23,'#a38e62')
  line(546,cy+22,734,cy+22,'#a38e62')
  for(let j=0;j<4;j++){
   const lit=s.flags.stars&(1<<j),cx=580+40*j
   if(lit)shine(cx,cy,31,'#52f5db70')
   gem(cx,cy,11,lit?teal:'#b9c1d4')
   gem(cx,cy,8,lit?'#29a694':dark)
   if(lit)gem(cx,cy,4,'#fff')
  }
 }
 if(ping&&now-ping.at<2000){
  ring(ping.x,ping.y,18+(now-ping.at)%600/30,colors[ping.seat],4);gem(ping.x,ping.y,5,gold)
 }
 if(s.dead){box(0,0,W,H,'#1d062586');badge(W/2,H/2,'Try again',gold)}
 if(s.count){box(0,0,W,H,'#01021966');text(640,351,String(Math.ceil(s.count/60)),gold,92)}
}

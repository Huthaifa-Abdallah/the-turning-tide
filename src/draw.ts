import {scene,puzzleTitle,pigments,pigmentInk,isMix,pickups,W,H,type Obj,type Profile} from './maps.ts'
import {bladeAt,colors,door,device as focused,enemy,active,type State,type Player} from './sim.ts'
const canvas=document.querySelector('canvas')!
const screen=canvas.getContext('2d',{alpha:false})!
const cache=document.createElement('canvas')
cache.width=W;cache.height=H
let c=screen,cached=''
const eclipse=new Image();eclipse.src='/eclipse.png'
const bg=new Image();bg.src='/temple.png'
const atlas=new Image();atlas.src='/realms.png'
const gold='#ffe298',dark='#071226',teal='#8cffe3'
const pi=Math.PI
function box(x:number,y:number,w:number,h:number,color:string){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)
}
function line(x:number,y:number,u:number,v:number,col:string,width=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function ring(x:number,y:number,r:number,col:string,w=2,amount=1){
 c.beginPath();c.arc(x,y,r,-pi/2,2*pi*amount-pi/2);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function shine(x:number,y:number,r:number,col:string){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function gem(x:number,y:number,r:number,col:string){
 c.save();c.translate(x,y);c.rotate(pi/4);box(-r,-r,r*2,r*2,col);c.restore()
}
function text(x:number,y:number,value:string,col=gold,size=16){
 c.font='800 '+size+'px "Outfit Variable",sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=col;c.fillText(value,x,y)
}
function badge(x:number,y:number,label:string,color=gold){
 c.font='800 15px "Outfit Variable",sans-serif'
 const w=Math.max(28,Math.ceil(c.measureText(label).width)+16)
 box(x-w/2-1,y-13,w+2,26,color);box(x-w/2,y-12,w,24,dark);text(x,y+1,label,color,15)
}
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
function device(o:Obj,i:number,s:State,t:number){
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
function courier(p:Player,i:number,t:number,dir:number,dead:number,skin:number){
 const main=colors[p.el],shade=(p.el?['#067295','#4155ac','#318890']:['#c44323','#9a3046','#e1731a'])[skin],cloth=['#81233c','#1f795c','#842fc7'][skin]
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(dir,1)
 if(dead)c.globalAlpha=dead/36
 shine(0,-28,44,main+'50')
 box(-14,-3,28,4,'#02071894')
 const stride=p.dx?Math.sin(t*21)*5:0
 box(-10+stride,-9,8,9,dark);box(3-stride,-9,8,9,dark)
 c.translate(0,Math.round(p.ground?Math.sin(t*4)*1.5:0))
 box(-12,-25,24,19,shade);box(-14,-15,28,8,shade);box(-13,-10,26,2,gold)
 box(-17,-42,32,18,shade);box(-13,-47,24,26,shade);box(-10,-49,16,3,main)
 box(-8,-40,25,15,'#ffdfa9');box(-5,-42,18,19,'#fff1ca')
 // Faces remain tied to the courier, even when players trade elements.
 const blink=(Math.floor(t*8)+i*7)%33===32
 for(const x of [-4,9]){
  if(blink||(!i&&skin===0&&x===9))box(x-1,-34,6,2,dark)
  else if(!i&&skin===2){box(x-1,-35,6,2,dark);box(x,-37,4,2,dark)}
  else{box(x,-37,5,8,dark);box(x+1,-37,2,2,'#ffffff')}
 }
 if(i&&skin===0){box(-7,-30,4,2,'#ff9284');box(12,-30,4,2,'#ff9284')}
 if(skin===1&&!i){line(-6,-40,1,-37,dark,3);line(9,-37,15,-40,dark,3)}
 if(skin===1&&i){ring(-2,-34,6,'#3b1d2b',3);ring(-2,-34,5,gold,2);line(-7,-36,-14,-42,gold,2)}
 box(4,-29,skin===2&&!i?6:3,2,'#8d4348')
 box(-15,-25,29,6,cloth);box(-20,-23,9,6,cloth)
 box(-30,-23+Math.sin(t*9)*3,13,5,cloth)
 box(-14,-19,8,10,'#6e4016');box(-13,-17,6,6,'#fff294')
 if(p.dash)for(let k=0;k<6;k++)box(-22-k*8,-11-k*4,21,2,main)
 if(p.ward){ring(0,-25,37,'#f2efff',3);ring(0,-25,41,'#bea6ff',2,p.ward/49)}
 if(i&&skin===1){
  box(-17,-52,29,10,'#50408e');box(-20,-46,39,5,gold);gem(-5,-49,4,main)
 }else if(!i&&skin===2){
  box(-19,-46,39,6,gold);box(-13,-52,25,7,shade);box(-10,-58,17,6,main);gem(-7,-60,5,gold)
 }else if(skin===1){
  for(const k of [-1,1]){box(k*15-4,-50,8,16,gold);box(k*19-3,-56,6,12,main)}
  box(-16,-44,32,4,gold);gem(0,-46,6,main)
 }else if(skin===2){
  box(-19,-43,38,5,shade);box(-13,-50,25,8,shade);box(-6,-57,12,9,main)
  for(let k=-1;k<2;k++)gem(k*9,-44,4,gold)
 }else if(!i){for(const x of [-12,9]){gem(x,-48,7,main);gem(x,-49,3,'#fffee6')}}
 else{gem(-2,-54,6,main);gem(-2,-54,3,'#f6ffff')}
 c.restore()
}
export type Ping={x:number,y:number,seat:number,at:number}
export function draw(s:State,seat:number,online:boolean,ping:Ping|null,now:number,profiles:Profile[],opt:{motion:boolean,contrast:boolean,labels:boolean},solo=false){
 const t=opt.motion?now/1000:0,m=scene(s)
 const biome=m.race?(s.level-12)%3:m.puzzle?(s.part+s.level)%3:m.zone
 const accent=m.race?['#ffdf80','#ffad8c','#a2f8ff'][biome]:['#82edc7','#ffc281','#b5c7ff','#f2a7ff','#ffda7c','#84ffdc','#80ebff'][m.zone]
 const key=[s.level,s.part,opt.contrast,atlas.naturalWidth,bg.naturalWidth,eclipse.naturalWidth].join('/')
 if(key!==cached){
 cached=key;c=cache.getContext('2d')!
 box(0,0,W,H,dark)
 if(eclipse.naturalWidth&&(m.arena||s.level===18||m.puzzle&&biome===0))c.drawImage(eclipse,0,0,W,H)
 else if(atlas.naturalWidth&&biome!==0){
  const h=atlas.naturalHeight/2
  if(biome===3){c.save();c.translate(W,0);c.scale(-1,1)}
  c.drawImage(atlas,0,biome===1?0:h,atlas.naturalWidth,h,W*-0.01,0,W*1.02,H)
  if(biome===3)c.restore()
 }else if(bg.naturalWidth)c.drawImage(bg,0,0,W,H)
 box(0,0,W,H,['#06142895','#321023a8','#12173aa1','#390c3eb7','#041a3177','#0b112d88','#080e256b'][m.zone])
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
 c=screen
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
 if(opt.motion)for(let n=0;n<42;n++)box((n*67+t*9)%W,H-((t*13+n*59)%H),2,2,n%2?gold:accent)
 m.end.forEach(([x,y],i)=>{
  arch(x,y,colors[i],door(s,m.race?i:s.p[0].el===i?0:1),s.finish,i)
  if(!active(s,m.needs)){
   box(x-11,y-32,22,15,dark);ring(x,y-34,6,gold,3);box(x-9,y-32,18,14,gold);box(x-2,y-28,4,7,dark)
  }
  if(m.race)for(let j=0;j<7;j++)for(let k=0;k<2;k++)box(x-42+k*9,y-98+j*9,9,9,(k+j)%2?dark:'#fff')
 })
 for(const o of m.items)if(o.k==='ember'||o.k==='rain')liquid(o,o.y,t)
 m.items.forEach((o,j)=>{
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
  courier(p,i,t,p.face,s.dead,profiles[i].skin)
  if(m.arena){
   if(s.t-s.flags['hit'+i]<8)ring(p.x,p.y-24,30,'#fff0f4',5)
   box(p.x-26,p.y-70,52,10,dark)
   for(let h=0;h<3;h++)box(p.x-24+h*17,p.y-68,14,6,s.flags['hp'+i]>h?colors[i]:'#435271')
   box(p.x+13*p.face-7,p.y-25,14,9,dark);box(p.x+18*p.face-5,p.y-23,10,4,colors[i])
  }
  const use=m.arena?undefined:focused(s,i),mine=!(online||solo)||seat===i
  const action=use&&mine?(use.k==='swap'||(use.k==='dial'&&m.puzzle==='sync')?'Hold ':'')+(online||solo||!i?'E':'↓'):''
  if(solo&&mine){
   box(p.x-18,p.y+2,36,4,teal)
   for(let n=0;n<5;n++)box(p.x-9+n*2,p.y-68+n*2,18-n*4,2,teal)
  }
  if(action||opt.labels){
   const title=action||profiles[i].name+(online&&mine?' •':'')
   const other=s.p[1-i],overlap=i===1&&Math.abs(p.x-other.x)<118&&Math.abs(p.y-other.y)<30
   const y=Math.max(16,p.y-(m.arena?94:82)-(overlap?32:0)),x=Math.max(88,Math.min(1192,p.x))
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

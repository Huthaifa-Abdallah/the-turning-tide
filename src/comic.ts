// Paints Chronicle panels and champion showcases from the game's own sprites and backdrops.
import {hero,type Pose} from './heroes.ts'
import {colors} from './sim.ts'
import {whoIs,painted,type Panel,type Who} from './lore.ts'
type Ctx=CanvasRenderingContext2D
const files:Record<string,string>={garden:'/temple.png',realms:'/realms.png',valley:'/moon.png',sea:'/eclipse.png',seventh:'/quest/seventh.png',morrath:'/quest/morrath.png'}
const art:Record<string,HTMLImageElement>={}
let loading:Promise<void>|undefined
export function loadArt(){
 return loading??=Promise.all([...Object.entries(files),...Object.entries(painted).map(([id,src])=>['paint-'+id,src])].map(([key,src])=>new Promise<void>(done=>{
  const im=new Image();im.onload=im.onerror=()=>done();im.src=src;art[key]=im
 }))).then(()=>{})
}
// Backdrop regions as fractions of their image. The valley crop stays above the painted couriers.
const regions:Record<string,[string,number,number,number,number]>={
 garden:['garden',0,0,1,1],forge:['realms',0,0,1,.5],spire:['realms',0,.5,1,.5],valley:['valley',.36,0,.64,.45],sea:['sea',0,0,1,1]
}
const pi=Math.PI,clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const rnd=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
export function backdrop(c:Ctx,key:string,x:number,y:number,w:number,h:number,at:[number,number,number]=[.5,.5,1]){
 const [name,rx,ry,rw,rh]=regions[key],im=art[name]
 if(!im?.naturalWidth){c.fillStyle='#0a1430';c.fillRect(x,y,w,h);return}
 const sw=rw*im.naturalWidth,sh=rh*im.naturalHeight,scale=Math.max(w/sw,h/sh)*at[2],vw=w/scale,vh=h/scale
 c.drawImage(im,rx*im.naturalWidth+clamp(at[0]*sw-vw/2,0,sw-vw),ry*im.naturalHeight+clamp(at[1]*sh-vh/2,0,sh-vh),vw,vh,x,y,w,h)
}
function box(c:Ctx,x:number,y:number,w:number,h:number,col:string){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
function shape(c:Ctx,p:number[],col:string,stroke=''){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
 c.closePath();c.fillStyle=col;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.lineJoin='round';c.stroke()}
}
function blob(c:Ctx,x:number,y:number,r:number,col:string){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function ground(c:Ctx,w:number,h:number,kind:string,bg:string){
 const y=h-28
 const [body,top,edge]=kind==='ice'?['#2f5878','#e6f9ff','#8fc6e6']:bg==='forge'?['#1b0e17','#d08a3c','#4d2420']:bg==='spire'?['#15123a','#b9a0ff','#352c70']:bg==='sea'?['#120c2c','#ff9a7a','#3a2050']:['#0a162e','#9bd0ae','#223c56']
 box(c,0,y,w,28,body)
 for(let x=-12;x<w;x+=47){box(c,x,y+9,44,7,edge+'66');box(c,x+22,y+19,44,7,edge+'44')}
 box(c,0,y,w,3,top);box(c,0,y+3,w,2,edge)
 for(let x=9;x<w;x+=61)box(c,x,y+3,13,3,top+'88')
}
function soldier(c:Ctx,x:number,y:number,s:number,side:number,k:number){
 const body=side?'#0f2148':'#35101e',eye=colors[side],dir=side?-1:1
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir*s,s)
 box(c,-7,-18,14,18,body);shape(c,[-9,-17,0,-33,9,-17],body);box(c,-9,-24,18,9,body)
 box(c,12,-44,2,44,body);shape(c,[10,-44,13,-54,16,-44],eye+'cc')
 box(c,0,-22,3,3,eye);box(c,5,-22,3,3,eye)
 if(k%3===0){box(c,-12,-40,2,40,body);shape(c,[-10,-40,-10,-30,2,-35],side?'#2a5ad0':'#c8243c')}
 c.restore()
}
function ship(c:Ctx,x:number,y:number,s:number,tilt:number,flag:string){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s)
 shape(c,[-34,-12,34,-12,24,4,-26,4],'#1a1230','#0a0f24');box(c,-30,-12,60,3,'#5a3a2a')
 box(c,-2,-62,3,50,'#2a1c2c');box(c,-20,-40,3,28,'#2a1c2c')
 shape(c,[2,-58,24,-40,2,-22],'#e9e2d0cc');shape(c,[-17,-38,-2,-28,-17,-16],'#d6cdb8cc')
 shape(c,[1,-62,1,-70,14,-66],flag)
 c.restore()
}
function envelope(c:Ctx,x:number,y:number,s:number,turn:number){
 c.save();c.translate(x,y);c.rotate(turn);c.scale(s,s)
 blob(c,0,0,26,'#fff1b855')
 shape(c,[-13,-9,13,-9,13,9,-13,9],'#fff3d2','#0a0f24')
 c.beginPath();c.moveTo(-13,-9);c.lineTo(0,2);c.lineTo(13,-9);c.strokeStyle='#b79a6a';c.lineWidth=1.5;c.stroke()
 const p:number[]=[]
 for(let j=0;j<10;j++){const a=-pi/2+j*pi/5,q=j%2?2.2:5;p.push(Math.cos(a)*q,2+Math.sin(a)*q)}
 shape(c,p,'#ffcf4a','#8a5a16')
 c.restore()
}
function trail(c:Ctx,x:number,y:number,u:number,v:number,bend:number){
 for(let k=0;k<=14;k++){
  const f=k/14,px=x+(u-x)*f,py=y+(v-y)*f-Math.sin(f*pi)*bend
  box(c,px,py,3,3,k%2?'#ffe298cc':'#ffffff77')
 }
}
function weather(c:Ctx,name:string,w:number,h:number,g:number){
 const steam=name.startsWith('steam')?Number(name.slice(5)):0,rain=name==='rain'?1:name==='rain2'?2:0
 if(steam){
  for(let k=0;k<steam*10;k++)blob(c,rnd(k+7)*w,rnd(k+41)*h*.8,46+rnd(k+90)*84,'#eef2f8'+['26','33','44'][steam-1])
  box(c,0,0,w,h,'#c9d2de'+['1c','30','4a'][steam-1])
 }
 if(rain)for(let k=0;k<70*rain;k++){
  const x=rnd(k+3)*w*1.1,y=rnd(k+19)*h
  c.beginPath();c.moveTo(x,y);c.lineTo(x-5,y+17);c.strokeStyle='#d2f1ff99';c.lineWidth=1.5;c.stroke()
 }
 if(name==='embers')for(let k=0;k<46;k++){
  const s=2+k%3;box(c,rnd(k+5)*w,rnd(k+61)*h*.95,s,s,['#ffd27acc','#ff9852cc','#ff5a3aaa'][k%3])
 }
 if(name==='snow')for(let k=0;k<64;k++){
  const x=rnd(k+11)*w,y=rnd(k+73)*h
  if(k%5)box(c,x,y,2+k%2,2+k%2,'#ffffffcc')
  else{box(c,x-3,y,7,1,'#ffffff');box(c,x,y-3,1,7,'#ffffff')}
 }
 if(name==='rays')for(let k=0;k<6;k++){
  const x=w*(.18+k*.14);shape(c,[w*.62,-20,x-34,h,x+44,h],'#ffe29812')
 }
 if(name==='keepers'){
  for(let k=0;k<9;k++){soldier(c,w*(.03+k*.047),h-4-k%3*5,1.15+k%2*.25,0,1);soldier(c,w*(.97-k*.047),h-4-k%3*5,1.15+k%2*.25,1,1)}
  for(let k=0;k<5;k++){blob(c,w*(.06+k*.09),h-70-k%2*26,24,'#ffb04a66');blob(c,w*(.94-k*.09),h-70-k%2*26,24,'#6feaff55')}
 }
 if(name==='armies'||name==='armyfire')for(let k=0;k<8;k++){
  const y=g-k%3*3,s=1.2+k%3*.22
  soldier(c,w*(.02+k*.042),y,s,0,k)
  if(name==='armies')soldier(c,w*(.98-k*.042),y,s,1,k)
  else soldier(c,w*(.98-k*.036),y,s*.9,0,k+1)
 }
 if(name==='clash'){
  const p:number[]=[]
  for(let j=0;j<24;j++){const a=j*pi/12,q=j%2?26:74+rnd(j)*26;p.push(w/2+Math.cos(a)*q,g-74+Math.sin(a)*q*.8)}
  blob(c,w/2,g-74,150,'#fff4c070');shape(c,p,'#fff7d6');blob(c,w/2,g-74,44,'#ffffff')
 }
 if(name==='frozen'){
  for(let k=0;k<11;k++){
   const x=w*(.05+k*.09)+rnd(k+2)*20
   if(Math.abs(x-w/2)<w*.15)continue
   const tall=64+rnd(k+33)*110,wide=22+rnd(k+8)*22,lean=(rnd(k+17)-.5)*26
   shape(c,[x-wide,g,x+lean,g-tall,x+wide,g],'#bfe9ffd8','#eaffff')
   shape(c,[x-wide*.2,g,x+lean,g-tall,x-wide,g],'#ffffff88')
  }
  shape(c,[w*.9,g,w*.84,g-70,w*.72,g-108,w*.62,g-86,w*.7,g-78,w*.76,g-40,w*.72,g],'#9fdcffcc','#eaffff')
  shape(c,[w*.1,g,w*.14,g-52,w*.11,g-84,w*.2,g-112,w*.19,g-70,w*.25,g-92,w*.27,g-40,w*.24,g],'#ffd0a0aa','#eaffff')
  box(c,0,0,w,h,'#dff6ff1c')
 }
 if(name==='ships'){ship(c,w*.5,g-46,1.5,.42,'#55eeff');ship(c,w*.8,g-34,1.1,-.5,'#55eeff');ship(c,w*.68,g-70,.8,.2,'#55eeff')}
 if(name==='kingfisher')ship(c,w*.68,g-40,1.9,.36,'#55eeff')
 if(name==='mail'){
  trail(c,w*.14,g-70,w*.86,g-70,62)
  envelope(c,w*.3,g-116,1.2,-.3);envelope(c,w*.72,g-112,1.2,.35)
 }
 if(name==='mailout'){trail(c,w*.42,g-96,w*.97,g-176,26);envelope(c,w*.78,g-160,1.6,-.35)}
 if(name==='mailin'){trail(c,w*.02,g-168,w*.5,g-104,22);envelope(c,w*.36,g-140,1.6,.3)}
}
// The 'rens' fx. Rens bob, so they are painted every frame over the still backdrop, behind the cast.
function rens(c:Ctx,w:number,g:number,t:number){
 for(let k=0;k<6;k++){
  const s=1.15+rnd(k+4)*.75,x=w*(.08+k*.168)+(rnd(k+9)-.5)*22,y=g-48-rnd(k+21)*60+Math.sin(t*1.4+k*1.9)*5
  c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=.86
  blob(c,0,-4,40,'#9fb0ff33')
  c.beginPath();c.arc(0,-14,15,pi,0)
  for(let j=0;j<7;j++)c.lineTo(15-j*5,(j%2?12:19)+Math.sin(t*3+j+k)*2)
  c.closePath();c.fillStyle='#05040c';c.fill();c.strokeStyle='#aab6ff55';c.lineWidth=1.5;c.stroke()
  for(const d of [-6,6]){
   c.beginPath();c.ellipse(d,-13,3.4,4.6,0,0,2*pi);c.fillStyle='#e6efff';c.fill()
   c.beginPath();c.ellipse(d,-12,1.6,2.6,0,0,2*pi);c.fillStyle='#05040c';c.fill()
  }
  c.restore()
 }
}
const FRONT=new Set(['barrel','pillar'])
function prop(c:Ctx,name:string,x:number,g:number,h:number){
 if(name==='lantern'||name==='deadlantern'){
  const lit=name==='lantern',metal=lit?'#c9a05a':'#59657a'
  box(c,x-2,g-132,5,132,'#1a2236');box(c,x-8,g-6,17,6,metal);box(c,x-2,g-132,26,4,'#1a2236')
  if(lit)blob(c,x+22,g-106,70,'#ffcf6a8c')
  box(c,x+13,g-128,18,5,metal);box(c,x+14,g-123,16,26,lit?'#fff2a8':'#2c3648');box(c,x+13,g-98,18,5,metal)
  box(c,x+21,g-123,2,26,metal);box(c,x+14,g-111,16,2,metal)
 }
 if(name==='barrel'){
  box(c,x-27,g-50,54,50,'#0a0f24');box(c,x-25,g-48,50,46,'#7a4a26');box(c,x-25,g-48,7,46,'#5b3413');box(c,x+12,g-48,13,46,'#96602f')
  for(const y of [g-40,g-14])box(c,x-27,y,54,6,'#c9a05a')
  box(c,x-23,g-50,46,5,'#55eeff');box(c,x-15,g-50,12,2,'#eaffff')
 }
 if(name==='pillar'){
  box(c,x-28,0,56,g,'#0a0f24');box(c,x-25,0,50,g,'#2a1a24');box(c,x-25,0,9,g,'#1b1019');box(c,x+13,0,12,g,'#4a2a2c')
  for(let y=14;y<g;y+=34)box(c,x-25,y,50,3,'#150c14')
  box(c,x-32,g-16,64,16,'#3a222a');box(c,x-32,g-16,64,3,'#d08a3c')
 }
 if(name==='puddle')for(const r of [26,46,70]){
  c.beginPath();c.ellipse(x,g+3,r,r*.16,0,0,2*pi);c.strokeStyle=r<30?'#eaffff':'#8feaf0aa';c.lineWidth=2;c.stroke()
 }
 if(name==='shrine'){
  blob(c,x,g-62,120,'#b79cff77');box(c,x-46,g-7,92,7,'#ddbeff');box(c,x-34,g-13,68,6,'#7864b3')
  for(const [r,col,lw] of [[46,'#7864b3',3],[40,'#c6a3fa',4],[30,'#fffdda',2]] as const){c.beginPath();c.arc(x,g-64,r,0,2*pi);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
  shape(c,[x-16,g-70,x+10,g-70,x+10,g-77,x+20,g-66,x-16,g-66],colors[0]);shape(c,[x+16,g-58,x-10,g-58,x-10,g-51,x-20,g-62,x+16,g-62],colors[1])
 }
 if(name==='telescope'){
  for(const d of [-16,0,16])shape(c,[x-2,g-58,x+2,g-58,x+d+2,g,x+d-2,g],'#1a2236')
  c.save();c.translate(x,g-62);c.rotate(-.62)
  box(c,-36,-9,74,18,'#0a0f24');box(c,-34,-7,70,14,'#c98a2e');box(c,-34,-7,70,4,'#ffe298');box(c,22,-10,16,20,'#ffcf4a');box(c,-40,-5,8,10,'#8a5a16')
  c.restore()
 }
 if(name==='chart'){
  for(const d of [-22,22])shape(c,[x+d-2,g-40,x+d+2,g-40,x+d*1.5+2,g,x+d*1.5-2,g],'#5b3413')
  box(c,x-48,g-126,96,90,'#0a0f24');box(c,x-45,g-123,90,84,'#c98a2e');box(c,x-41,g-119,82,76,'#101a3c')
  for(const r of [14,24,34]){c.beginPath();c.arc(x,g-81,r,0,2*pi);c.strokeStyle='#ffe29877';c.lineWidth=1.5;c.stroke()}
  c.beginPath();c.arc(x,g-81,9,.4,pi*1.6);c.strokeStyle='#eaf2ff';c.lineWidth=4;c.stroke()
  for(let k=0;k<9;k++)box(c,x-36+rnd(k+2)*72,g-114+rnd(k+9)*64,2,2,'#fff6c8')
  c.beginPath();c.moveTo(x-34,g-54);c.lineTo(x-10,g-70);c.lineTo(x+10,g-96);c.lineTo(x+34,g-110);c.strokeStyle='#ff6471';c.lineWidth=2.5;c.stroke()
 }
 if(name==='letters'){
  envelope(c,x-10,g-8,1.3,.1);envelope(c,x+12,g-14,1.3,-.25);envelope(c,x+2,g-24,1.3,.18)
 }
 if(name==='note'){
  blob(c,x,g-98,60,'#bfe9ff66');c.save();c.translate(x,g-98);c.rotate(-.12)
  shape(c,[-22,-15,22,-15,22,15,-22,15],'#f4fffc','#0a0f24')
  for(const y of [-7,0,7])box(c,-14,y,y===7?16:28,2,'#5a86b8')
  c.restore()
 }
 void h
}
export type Stage={paint:(t:number)=>void,ready:boolean}
// A panel is designed 250 units tall and as wide as its frame, so nothing is ever cropped.
// It keeps its still background in an offscreen canvas and repaints only the cast.
export function stage(cv:HTMLCanvasElement,p:Panel):Stage{
 const h=250,g=p.floor==='none'?h-8:h-28
 const c=cv.getContext('2d')!,back=document.createElement('canvas')
 const front=(p.props||[]).filter(q=>FRONT.has(q[0])),rear=(p.props||[]).filter(q=>!FRONT.has(q[0]))
 let w=0,k=1,size=''
 const self:Stage={ready:false,paint(t){
  const frame=cv.parentElement!,fw=frame.clientWidth,fh=frame.clientHeight
  if(!fw||!fh)return
  if(size!==fw+'x'+fh){
   size=fw+'x'+fh;k=Math.min(4,fh*Math.min(2,devicePixelRatio||1)/h);w=h*fw/fh
   cv.width=back.width=Math.round(w*k);cv.height=back.height=Math.round(h*k);self.ready=false
  }
  if(!self.ready){
   if(!art.garden?.complete)return
   const b=back.getContext('2d')!
   b.setTransform(k,0,0,k,0,0);b.imageSmoothingEnabled=false
   if(p.bg==='split'){
    backdrop(b,'forge',0,0,w,h,[.3,.5,1.15])
    b.save();b.beginPath();b.moveTo(w*.54,0);b.lineTo(w,0);b.lineTo(w,h);b.lineTo(w*.46,h);b.closePath();b.clip()
    backdrop(b,'garden',0,0,w,h,[.62,.5,1.15]);b.restore()
    shape(b,[w*.54-4,0,w*.54+4,0,w*.46+4,h,w*.46-4,h],'#0a0f24');shape(b,[w*.54-1.5,0,w*.54+1.5,0,w*.46+1.5,h,w*.46-1.5,h],'#ffe298')
   }else backdrop(b,p.bg,0,0,w,h,p.at)
   box(b,0,0,w,h,'#060c2440')
   if(p.tint)box(b,0,0,w,h,p.tint)
   if(p.floor!=='none')ground(b,w,h,p.floor||'',p.bg)
   for(const name of p.fx||[])weather(b,name,w,h,g)
   for(const [name,x] of rear)prop(b,name,x*w,g,h)
   self.ready=true
  }
  c.setTransform(1,0,0,1,0,0);c.drawImage(back,0,0);c.setTransform(k,0,0,k,0,0)
  if(p.fx?.includes('rens'))rens(c,w,g,t)
  // Morrath as he was and as he is: painted figures, not sprites, so they stand in the panel on their own.
  for(const key of ['seventh','morrath'])if(p.fx?.includes(key)){
   const im=art[key]
   if(im?.naturalWidth){const tall=g*(key==='morrath'?.98:.8),wide=tall*im.naturalWidth/im.naturalHeight;c.imageSmoothingEnabled=true;c.drawImage(im,w/2-wide/2,g-tall+(key==='morrath'?6:0)+Math.sin(t*1.4)*3,wide,tall);c.imageSmoothingEnabled=false}
  }
  // In a crowded or narrow frame the cast shrinks until neighbours stand clear of each other.
  const xs=(p.cast||[]).map(a=>a.x).sort((u,v)=>u-v)
  const fit=xs.length>1?Math.min(...xs.slice(1).map((x,n)=>x-xs[n]))*w/46:9
  ;(p.cast||[]).forEach((a,n)=>{
   const [seat,skin]=whoIs(a.who),s=Math.min(fit,(a.s||2.1)*1.13)
   c.save();c.translate(Math.round(a.x*w),g-(a.up||0));c.scale((a.face||1)*s,s)
   if(a.fade)c.globalAlpha=a.fade
   hero(c,seat,skin,a.traded?1-seat:seat,t+n*1.7,a.pose||{})
   c.restore()
  })
  for(const [name,x] of front)prop(c,name,x*w,g,h)
  const shade=c.createRadialGradient(w/2,h*.55,h*.5,w/2,h*.55,w*.72)
  shade.addColorStop(0,'#03061800');shade.addColorStop(1,'#03061899');c.fillStyle=shade;c.fillRect(0,0,w,h)
 }}
 return self
}
const homes:Record<string,[string,[number,number,number]]>={
 cinder:['forge',[.3,.55,1.5]],vulcan:['forge',[.72,.5,1.4]],sol:['spire',[.74,.35,1.5]],
 ripple:['garden',[.5,.6,1.6]],marina:['sea',[.75,.5,1.5]],glacier:['spire',[.3,.35,1.4]],
 pyra:['forge',[.5,.4,1.3]],koi:['garden',[.25,.6,1.5]]
}
// A champion on a pedestal in front of their home, used by profile cards and the courier picker.
export function showcase(cv:HTMLCanvasElement,id:string,who:Who,t:number,size:number,el=who[0],pose:Pose={}){
 const c=cv.getContext('2d')!,w=cv.width,h=cv.height,[bg,at]=homes[id]
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false
 backdrop(c,bg,0,0,w,h,at)
 box(c,0,0,w,h,'#050a1e5c')
 const y=h*.86,col=colors[el]
 blob(c,w/2,y-size*26,size*62,col+'55')
 c.beginPath();c.ellipse(w/2,y+size*2,size*30,size*5,0,0,2*pi);c.fillStyle='#03071acc';c.fill()
 c.beginPath();c.ellipse(w/2,y+size*2,size*30,size*5,0,0,2*pi);c.strokeStyle=col;c.lineWidth=Math.max(1.5,size*.6);c.stroke()
 c.beginPath();c.ellipse(w/2,y+size*2,size*22,size*3.4,0,0,2*pi);c.strokeStyle='#ffe29866';c.lineWidth=1;c.stroke()
 // A painted cut-out from lore.ts stands on the pedestal when there is one. Otherwise the sprite drawn in code does.
 const im=art['paint-'+id]
 if(im?.naturalWidth){
  const tall=Math.min(h*.8,size*120),wide=tall*im.naturalWidth/im.naturalHeight
  c.imageSmoothingEnabled=true;c.drawImage(im,w/2-wide/2,y+size*3-tall+Math.sin(t*1.6)*size*.8,wide,tall)
 }else{c.save();c.translate(Math.round(w/2),Math.round(y));c.scale(size,size);hero(c,who[0],who[1],el,t,{glory:1,...pose});c.restore()}
 const shade=c.createLinearGradient(0,h*.6,0,h)
 shade.addColorStop(0,'#03061800');shade.addColorStop(1,'#030618aa');c.fillStyle=shade;c.fillRect(0,0,w,h)
}

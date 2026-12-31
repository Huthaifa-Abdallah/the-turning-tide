// The first stage by moonlight (the whole climb is made in one night): the sky, the far country and the mountain the road climbs to, the soil the road is cut from
// and everything that grows on it. All of it is drawn here in code, and none of it touches the rules.
import {T,type World} from './world.ts'
type Ctx=CanvasRenderingContext2D
const pi=Math.PI
// The same number every time for the same place, so nothing that grows jumps about between frames.
export const hash=(x:number,y=0)=>{let h=(Math.imul(x|0,374761393)^Math.imul(y|0,668265263))>>>0;h=Math.imul(h^h>>>13,1274126177)>>>0;return ((h^h>>>16)>>>0)/4294967296}
// A picture drawn once at a quarter of its size on screen and shown with hard pixels, like the rest of the art.
function sheet(wd:number,ht:number,draw:(c:Ctx)=>void,hard=true){
 const cv=document.createElement('canvas');cv.width=wd;cv.height=ht
 const c=cv.getContext('2d')!;draw(c)
 if(hard){const im=c.getImageData(0,0,wd,ht),d=im.data;for(let k=3;k<d.length;k+=4)d[k]=d[k]<128?0:255;c.putImageData(im,0,0)}
 return cv
}
const blob=(c:Ctx,x:number,y:number,r:number,col:string)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()}
const shape=(c:Ctx,p:number[],col:string)=>{c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.closePath();c.fill()}
let sky:HTMLCanvasElement,clouds:HTMLCanvasElement,peak:HTMLCanvasElement,far:HTMLCanvasElement,near:HTMLCanvasElement
function make(){
 if(sky)return
 const tones=['#050a24','#08102e','#0b1638','#0f1d44','#142550','#1a2e5e','#21386c','#29427a','#324c86']
 sky=sheet(320,180,c=>{
  // Bands of colour from black-blue down to a paler horizon. Every other pixel of the next band is laid in first, so they step softly.
  for(let y=0;y<180;y++){
   const u=Math.min(.999,y/132)*(tones.length-1),k=Math.floor(u)
   c.fillStyle=tones[k];c.fillRect(0,y,320,1)
   if(u-k>.6){c.fillStyle=tones[k+1];for(let x=y%2;x<320;x+=2)c.fillRect(x,y,1,1)}
  }
  // Stars, and the moon the whole climb is made under.
  for(let k=0;k<90;k++){c.fillStyle=hash(k,3)>.7?'#fff6e0':'#aeb8e0';c.fillRect(Math.floor(hash(k,11)*320),Math.floor(hash(k,23)*120),1,1)}
  blob(c,62,44,21,'#16245a');blob(c,62,44,16,'#24347a');blob(c,62,44,12,'#f4f0e0');blob(c,58,40,3,'#dcd6c4');blob(c,66,48,4,'#dcd6c4');blob(c,60,50,2,'#dcd6c4')
 },false)
 clouds=sheet(480,96,c=>{
  const cloud=(x:number,y:number,s:number)=>{for(const [col,dy] of [['#16204a',3],['#2a3870',0]] as [string,number][]){for(const [dx,ey,r] of [[0,0,9],[11,-5,12],[25,-2,10],[37,2,7],[-11,3,6]])blob(c,x+dx*s,y+ey*s+dy,r*s,col);c.fillStyle=col;c.fillRect(x-14*s,y+2*s+dy,56*s,6*s)}}
  cloud(60,34,1);cloud(190,58,.7);cloud(300,26,1.2);cloud(420,60,.8);cloud(130,78,.5)
 })
 // Mount Hollowhorn, far off: snow on its shoulders and a ring of dark cloud round the top, where the road ends.
 peak=sheet(480,180,c=>{
  shape(c,[40,180,150,122,188,130,250,60,274,76,300,30,324,62,350,54,404,130,444,120,480,152,480,180],'#1c2a5e')
  shape(c,[300,30,324,62,350,54,404,130,444,120,480,152,480,180,360,180,330,96],'#263672')
  shape(c,[250,60,274,76,262,96,236,90],'#22306a')
  shape(c,[300,30,288,48,296,45,301,55,308,45,316,53,320,57],'#c9d6f2')
  shape(c,[250,60,242,71,250,68,256,75,263,68,267,72],'#c9d6f2')
  shape(c,[350,54,343,64,350,62,356,69,362,64],'#c9d6f2')
  c.fillStyle='#2a3a78';c.fillRect(0,160,480,20)
  for(const [x,y,rx,ry,col] of [[300,30,30,5,'#3a2a78'],[288,27,16,4,'#241a5a'],[314,33,18,4,'#4a3a90'],[300,24,10,3,'#140c3a']] as [number,number,number,number,string][]){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.fill()}
  c.fillStyle='#ff7ab0';c.fillRect(299,22,2,2)
 })
 const ridge=(a:number,b:number,q:number,base:number)=>(x:number)=>base+a*Math.sin(x/480*2*pi*2+q)+b*Math.sin(x/480*2*pi*5+q*2.3)
 far=sheet(480,180,c=>{
  const y=ridge(9,4,1,84)
  for(let x=0;x<480;x++){c.fillStyle='#16284e';c.fillRect(x,Math.round(y(x)),1,180);c.fillStyle='#22386a';c.fillRect(x,Math.round(y(x)),1,2)}
  // Woods on the far slopes, and the valley's bell tower with a few roofs round it.
  for(let k=0;k<26;k++){const x=hash(k,7)*480,r=3+hash(k,9)*3;blob(c,x,y(x)+3+hash(k,3)*22,r,'#102040')}
  const tx=338,ty=Math.round(y(tx))
  c.fillStyle='#3a4670';c.fillRect(tx,ty-22,7,24);c.fillStyle='#2a3560';c.fillRect(tx+5,ty-22,2,24)
  shape(c,[tx-2,ty-22,tx+3.5,ty-31,tx+9,ty-22],'#4a2a4a');c.fillStyle='#ffd98a';c.fillRect(tx+2,ty-19,3,4)
  for(const [dx,wd] of [[-16,10],[12,9],[25,11],[-30,8]]){c.fillStyle='#3a4670';c.fillRect(tx+dx,ty-4,wd,7);shape(c,[tx+dx-1,ty-4,tx+dx+wd/2,ty-10,tx+dx+wd+1,ty-4],'#4a2a4a');c.fillStyle='#ffd98a';c.fillRect(tx+dx+3,ty-2,2,3)}
 })
 near=sheet(480,180,c=>{
  const y=ridge(11,5,2.4,101)
  for(let x=0;x<480;x++){const top=Math.round(y(x));c.fillStyle='#14304a';c.fillRect(x,top,1,180);c.fillStyle='#22486a';c.fillRect(x,top,1,2);if(hash(x,3)>.7){c.fillStyle='#102840';c.fillRect(x,top+6+Math.floor(hash(x,5)*30),2,1)}}
  // Trees along the near ridge: round ones and a few pines.
  for(let k=0;k<17;k++){
   const x=14+k*28+hash(k,2)*14,gy=y(x)+1
   if(hash(k,4)<.3){c.fillStyle='#1c1a2e';c.fillRect(x-1,gy-5,2,6);for(let q=0;q<3;q++)shape(c,[x-7+q*1.5,gy-4-q*6,x,gy-16-q*6,x+7-q*1.5,gy-4-q*6],q%2?'#0e2a3c':'#0b2234')}
   else{const r=6+hash(k,6)*4;c.fillStyle='#1c1a2e';c.fillRect(x-1,gy-8,2,9);blob(c,x,gy-9-r*.6,r,'#102c40');blob(c,x-r*.4,gy-10-r*.8,r*.6,'#1a3e56');blob(c,x+r*.5,gy-8-r*.5,r*.45,'#0c2436')}
  }
 })
}
// The sky slides slowly as the party walks, and the country below sinks away as they climb.
export function nightSky(c:Ctx,cam:number,cy:number,t:number){
 make()
 c.imageSmoothingEnabled=false
 c.drawImage(sky,0,0,1280,720)
 const up=130-cy,g=c.createRadialGradient(248,176,10,248,176,230)
 g.addColorStop(0,'#dfe9ff3a');g.addColorStop(1,'#dfe9ff00');c.fillStyle=g;c.fillRect(18,-54,460,460)
 const tile=(im:HTMLCanvasElement,par:number,y:number,drift=0)=>{const wd=im.width*4,off=((drift-cam*par)%wd+wd)%wd-wd;for(let x=off;x<1280;x+=wd)c.drawImage(im,Math.round(x),Math.round(y),wd,im.height*4)}
 tile(clouds,.02,26+up*.02,t*5)
 c.drawImage(peak,Math.round(-250-cam*.03),Math.round(40+up*.05),1920,720)
 // Bats, far off.
 c.fillStyle='#0a1230'
 for(let k=0;k<5;k++){
  const x=((t*(16+k*3)+k*390)%1700)-200,y=96+k*27+Math.sin(t*.8+k)*9+up*.03,wing=Math.floor(t*5+k)%2?-3:2
  c.fillRect(Math.round(x),Math.round(y),4,2);c.fillRect(Math.round(x-5),Math.round(y+wing),5,2);c.fillRect(Math.round(x+4),Math.round(y+wing),5,2)
 }
 tile(far,.08,up*.09)
 tile(near,.2,up*.18)
 // Haze where the land meets the sky.
 const haze=c.createLinearGradient(0,300+up*.1,0,470+up*.1);haze.addColorStop(0,'#5a6ab000');haze.addColorStop(1,'#5a6ab030');c.fillStyle=haze;c.fillRect(0,300+up*.1,1280,170)
}
// Soil with a cap of turf. The courses are laid out on the world, not on the block, so neighbouring pieces join without a seam.
export function earth(c:Ctx,x:number,y:number,wd:number,ht:number,cam:number,cy:number,turf=true){
 const l=Math.max(x,cam-8),r=Math.min(x+wd,cam+1288),top=Math.max(y,cy-8),bot=Math.min(y+ht,cy+728)
 if(l>=r||top>=bot)return
 c.save();c.beginPath();c.rect(l,top,r-l,bot-top);c.clip()
 c.fillStyle='#322e42';c.fillRect(l,top,r-l,bot-top)
 for(let yy=Math.floor(top/30)*30;yy<bot;yy+=30){
  const row=Math.round(yy/30),deep=Math.min(5,Math.max(0,Math.floor((yy-y)/70)))
  c.fillStyle=row%2?'#040a261c':'#6a8abf0d';c.fillRect(l,yy,r-l,30)
  if(deep){c.fillStyle=['','#0e102a18','#0e102a30','#0e102a48','#0e102a60','#0e102a78'][deep];c.fillRect(l,yy,r-l,30)}
  c.fillStyle='#040a2620';c.fillRect(l,yy+28,r-l,2)
  for(let xx=Math.floor(l/60)*60;xx<r;xx+=60){
   const h=hash(xx,yy),ox=Math.floor(h*977)%44,oy=4+Math.floor(h*571)%16
   if(h<.42){c.fillStyle=h<.2?'#3f3f51':'#26253a';c.fillRect(xx+ox,yy+oy,h<.1?10:6,h<.1?5:4)}
   else if(h>.88){c.fillStyle='#3d5074';c.fillRect(xx+ox,yy+oy,13,8);c.fillStyle='#526a92';c.fillRect(xx+ox+1,yy+oy,10,3)}
   else if(h>.8){c.fillStyle='#222037';c.fillRect(xx+ox,yy+oy,16,2);c.fillRect(xx+ox+14,yy+oy+2,2,5)}
  }
 }
 if(turf&&y>=cy-20&&y<=cy+728){
  c.fillStyle='#1c1c33';c.fillRect(l,y+13,r-l,5)
  c.fillStyle='#195349';c.fillRect(l,y,r-l,14)
  c.fillStyle='#276851';c.fillRect(l,y,r-l,9)
  c.fillStyle='#427e67';c.fillRect(l,y,r-l,3)
  // The turf hangs over the soil in uneven teeth.
  for(let xx=Math.floor(l/10)*10;xx<r;xx+=10){const h=hash(xx,y);c.fillStyle='#195349';c.fillRect(xx+1,y+14,6,2+Math.floor(h*8));if(h>.55){c.fillStyle='#276851';c.fillRect(xx+3,y+9,4,5)}}
 }
 c.restore()
}
// What grows on a stage: [x, y, kind, seed]. 0 a tuft of grass, 1 a flower, 2 a bush, 3 a stone, 4 a mushroom, 5 a tree, 6 reeds.
type Plant=number[]
const grown=new WeakMap<World,{back:Plant[],front:Plant[]}>()
function grow(w:World){
 const back:Plant[]=[],front:Plant[]=[],busy:number[][]=[]
 // Places kept clear, so nothing hides a trap or something to use: [x, y, half its width].
 for(const k of w.spikes)busy.push([k[0]+k[2]/2,k[1],k[2]/2+18])
 for(const k of [...w.jets,...w.pads,...w.crates,...w.levers,...w.plates,...w.keys])busy.push([k[0],k[1],48])
 for(const k of w.wells)busy.push([k[0],k[1],110])
 for(const k of w.cages)busy.push([k.x,k.y,90])
 for(const k of w.gates)busy.push([k.x+20,k.y1,46])
 for(const r of w.runes)for(const k of r.stones)busy.push([k[0],k[1],40])
 for(const k of w.blocks)busy.push([k[0]+k[2]/2,k[1],k[2]/2+30])
 if(w.shop!==-1)busy.push([w.shop-20,w.shopY,210])
 busy.push([w.exit+20,w.exitY,150])
 const clear=(x:number,y:number,half:number)=>!busy.some(b=>Math.abs(b[0]-x)<b[2]+half&&Math.abs(b[1]-y)<44)
 // Nothing grows where rock stands on the ground, hangs low over it, or shuts out the sky.
 const open=(x:number,y:number,room:number)=>!w.solids.some(r=>x>r[0]-2&&x<r[0]+r[2]+2&&r[1]<y-1&&r[1]+r[3]>y-room)
 const roofed=(x:number,y:number)=>w.roofs.some(([a,b,ry])=>x>a&&x<b&&ry<y&&ry>y-460)
 for(const r of w.solids){
  if(r[5]||r[2]<=T)continue
  let tree=-999
  for(let x=r[0]+9;x<r[0]+r[2]-6;x+=17){
   const y=r[1],h=hash(x,y),seed=Math.floor(h*9973)
   if(!open(x,y,34)||roofed(x,y))continue
   if(h<.46)back.push([x,y,0,seed])
   else if(h<.6){if(clear(x,y,6))back.push([x,y,1,seed])}
   else if(h<.64){if(clear(x,y,30)&&open(x,y,70))back.push([x,y,2,seed])}
   else if(h<.665)back.push([x,y,3,seed])
   else if(h<.685){if(clear(x,y,8))back.push([x,y,4,seed])}
   else if(h<.76){if(x-tree>330&&x>r[0]+70&&x<r[0]+r[2]-70&&clear(x,y,70)&&open(x,y,330)&&open(x-60,y,300)&&open(x+60,y,300)){tree=x;back.push([x,y,5,seed])}}
   else if(h<.8)back.push([x,y,6,seed])
   if(hash(x+5,y+3)<.26)front.push([x+8,y,0,seed+3])
  }
 }
 // Trees stand behind everything else that grows.
 back.sort((a,b)=>(b[2]===5?1:0)-(a[2]===5?1:0))
 const out={back,front};grown.set(w,out);return out
}
const petals=['#6a8abf','#6a3f5c','#6a7652','#6a57a3','#3d65bf','#6a6451']
function plant(c:Ctx,p:Plant,t:number,push:number){
 const [x,y,kind,seed]=p
 // Wind comes in slow waves along the road. A champion walking through bends what is near.
 const sway=Math.sin(t*1.6+x*.012)*1.5+Math.sin(t*.7+x*.004)*1.3+push
 const R=(dx:number,dy:number,wd:number,ht:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x+dx),Math.round(y+dy),wd,ht)}
 if(kind===0||kind===6){
  // Blades, each three short pieces that lean further the higher they go.
  const n=kind?4:3+seed%3,tall=kind?22+seed%10:8+seed%9
  for(let k=0;k<n;k++){
   const bx=(k-(n-1)/2)*(kind?3:4),ht=tall*(.62+((seed*(k+3))%10)/26),col=(k+seed)%2?'#21604e':'#35765d'
   for(let q=0;q<3;q++)R(bx+sway*(q+1)*(q+1)/7*(ht/14),-ht*(q+1)/3,2,Math.ceil(ht/3)+1,q===2&&k%2?'#4c8272':col)
   if(kind&&k%2)R(bx-1+sway*1.4*(ht/14),-ht-5,4,6,'#3b3740')
  }
 }else if(kind===1){
  const ht=12+seed%12,col=petals[seed%petals.length],top=sway*ht/12
  for(let q=0;q<3;q++)R(sway*(q+1)*(q+1)/9*(ht/12),-ht*(q+1)/3,2,Math.ceil(ht/3)+1,'#1d574b')
  R(-4,-5,4,2,'#276851');R(2,-8,4,2,'#276851')
  if(seed%3===0){R(top-3,-ht-6,8,8,col);R(top-1,-ht-4,4,4,'#6a7652')}
  else if(seed%3===1){R(top-1,-ht-7,4,10,col);R(top-4,-ht-4,10,4,col);R(top,-ht-3,2,2,'#282730')}
  else{R(top-3,-ht-3,8,5,col);R(top-2,-ht-6,2,4,col);R(top+2,-ht-6,2,4,col)}
 }else if(kind===2){
  const s=1+(seed%5)/9,lean=sway*.5
  for(const [dx,dy,r,col] of [[-13,-11,13,'#164a49'],[12,-10,12,'#164a49'],[0,-17,15,'#1a544f'],[-5,-22,9,'#296757'],[8,-18,6,'#296757']] as [number,number,number,string][]){c.fillStyle=col;c.beginPath();c.arc(Math.round(x+dx*s+lean*-dy/14),Math.round(y+dy*s),r*s,0,2*pi);c.fill()}
  const berry=seed%2?'#6a3766':'#6a7b6f'
  for(let k=0;k<4;k++)R((hash(seed,k)-.5)*34*s+lean,-8-hash(seed,k+9)*22*s,3,3,berry)
 }else if(kind===3){
  const wd=14+seed%12
  R(-wd/2,-8,wd,8,'#364e7f');R(-wd/2+2,-11,wd-5,4,'#364e7f');R(-wd/2+3,-10,wd-9,3,'#4c689d');R(-wd/2,-3,wd,3,'#293c6a');R(-wd/2+1,-12,5,3,'#276851')
 }else if(kind===4){
  const red=seed%2===0
  R(-2,-7,4,7,'#647da2');R(-7,-12,14,6,red?'#5e2e4b':'#5a5752');R(-5,-14,10,3,red?'#5e2e4b':'#5a5752');R(-4,-11,2,2,'#6a85ac');R(2,-13,2,2,'#6a85ac')
  if(seed%3===0){R(7,-4,2,4,'#647da2');R(5,-7,6,4,red?'#5e2e4b':'#5a5752')}
 }else{
  // A tree: the trunk stands still and the crown moves a little in the wind.
  const tall=96+seed%50,r=40+seed%16,lean=sway*.9
  R(-6,-tall,12,tall+2,'#302e3e');R(2,-tall,4,tall+2,'#232236');R(-6,-tall*.45,5,3,'#232236');R(-9,-3,18,4,'#282739')
  R(6,-tall*.6,14,4,'#302e3e');R(-18,-tall*.72,13,4,'#302e3e')
  const cx=x+lean,cy=y-tall-r*.5
  for(const [dx,dy,q,col] of [[-r*.62,r*.2,.72,'#134249'],[r*.66,r*.24,.68,'#134249'],[0,r*.3,.86,'#15484b'],[0,-r*.2,1,'#195352'],[-r*.34,-r*.42,.62,'#26645b'],[r*.3,-r*.1,.46,'#26645b'],[-r*.1,-r*.62,.4,'#3a7667']] as [number,number,number,string][]){c.fillStyle=col;c.beginPath();c.arc(Math.round(cx+dx+lean*-dy/60),Math.round(cy+dy),r*q,0,2*pi);c.fill()}
  for(let k=0;k<5;k++){c.fillStyle='#15484b';c.fillRect(Math.round(cx+(hash(seed,k)-.5)*r*1.5),Math.round(cy+(hash(seed,k+5)-.4)*r),4,3)}
 }
}
// Everything that grows on the road, in two passes: most of it behind the champions, a little short grass in front of their feet.
export function flora(c:Ctx,w:World,cam:number,cy:number,t:number,front:boolean,feet:number[][]){
 const {back,front:near}=grown.get(w)||grow(w)
 for(const p of front?near:back){
  if(p[0]<cam-90||p[0]>cam+1370||p[1]<cy-40||p[1]>cy+900)continue
  let push=0
  if(p[2]!==5&&p[2]!==3)for(const [fx,fy,vx] of feet)if(Math.abs(fy-p[1])<12&&Math.abs(fx-p[0])<26)push+=(p[0]>fx?1:-1)*(26-Math.abs(fx-p[0]))*.16+vx*.5
  plant(c,p,t,Math.max(-7,Math.min(7,push)))
 }
}

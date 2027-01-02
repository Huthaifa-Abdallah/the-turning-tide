import {fill,stroke,measure,banner} from '../i18n/canvas.ts'
import {arabic,translate,displayName,literal,shortName} from '../i18n/index.ts'
// Paints a Story stage: backdrop, road, things on it, foes, champions, shots and the heads-up display.
// Champions use the game's own sprites. Foes, the trader and the props are drawn here in code.
import {hero,staff} from '../heroes.ts'
import {stages,heroWho,heroTint,heroName,kits,skills,spellName,foeName} from './story.ts'
import {world,radius,threat,open as isOpen,bladeAt,dropY,CRUMBLE,DOME,HEARTS,STAGES,type S,type Foe,type Shot} from './sim.ts'
import {TRAITOR,CAPTAIN,KING,BRUTE,HOWL,BEG,GNASH,BLOOM,IMP,WISP,REN,WARDEN,CRATE,JET,build,under,moverX,moverY,targetY,batX} from './world.ts'
type Ctx=CanvasRenderingContext2D
const files:Record<string,[string,number,number]>={temple:['/temple.png',0,1],valley:['/moon.png',0,1],sea:['/eclipse.png',0,1],belfry:['/belfry.png',0,1],forge:['/realms.png',0,.5],spire:['/realms.png',.5,.5]}
const art:Record<string,HTMLImageElement>={}
const pixelArt=new Map<HTMLImageElement,HTMLCanvasElement>()
// Prepare small, crisp sprites once. The original assets remain available for menus.
function pixelSprite(im:HTMLImageElement):HTMLCanvasElement{
 const cached=pixelArt.get(im)
 if(cached)return cached
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,96/Math.max(im.naturalWidth,im.naturalHeight))
 canvas.width=Math.max(1,Math.round(im.naturalWidth*scale))
 canvas.height=Math.max(1,Math.round(im.naturalHeight*scale))
 const context=canvas.getContext('2d')!
 context.imageSmoothingEnabled=false
 context.drawImage(im,0,0,canvas.width,canvas.height)
 pixelArt.set(im,canvas)
 return canvas
}
// Painted sprites cut from the generated sheets (see ART.md). Anything that fails to load falls back to a shape drawn in code.
const sprites=['ren','wisp','brute','howler','warden','beggle','gnasher','bloom','imp','bat','morrath','pim','stall','tobin','folk','cage','crate','spikes','blade','rune','well','heart','pad']
export function loadQuestArt(){
 for(const [src] of Object.values(files))if(!art[src]){const im=new Image();im.src=src;art[src]=im}
 for(const name of sprites)if(!art[name]){const im=new Image();im.src='/quest/'+name+'.png';art[name]=im}
}
// Draws a sprite standing on (x, y) at a given height. Returns false when the picture is not there.
function put(c:Ctx,name:string,x:number,y:number,h:number,flip=1,alpha=1){
 const im=art[name]
 if(!im?.naturalWidth)return false
 const wd=h*im.naturalWidth/im.naturalHeight
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(flip,1);c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;c.drawImage(pixelSprite(im),-wd/2,-h,wd,h);c.restore()
 return true
}
const pi=Math.PI
// A particle. k is its shape: 0 a square chip, 1 a soft mote, 2 a streak along its path, 3 a flake that sways as it falls.
// g is its own gravity, back puts it behind the champions and foes, a is how solid it is.
export type Spark={x:number,y:number,vx:number,vy:number,t:number,life:number,col:string,r:number,k?:number,g?:number,back?:boolean,a?:number}
// The most particles ever on the screen. Past this, weather gives way to the fight.
export const SPARKS=300
export type View={sparks:Spark[],line:null|{name:string,col:string,text:string,age:number},banner:null|{top:string,main:string,sub:string,age:number},hint:string,me:number[],names:string[],shake:number,flash:number,cy:number,
 // Combat feedback. words float up from a blow, rings open around it, blame says what took the last heart, sting is the red edge on the side it came from.
 // swung and recoil hold the moment of each player's last heavy blow and last blocked one. tide is set when the Tide, not a foe, ended the stage.
 words:{x:number,y:number,text:string,col:string,age:number,size:number}[],rings:{x:number,y:number,r:number,col:string,age:number}[],
 blame:null|{title:string,tip:string,age:number},sting:{side:number,age:number},swung:number[],recoil:number[],tide:boolean,
 // keys holds the name of the ability key for each player on this screen. height is how far up the mountain the party is, in metres.
 keys:string[],height:number}
function glow(c:Ctx,x:number,y:number,r:number,col:string){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
// A Ren: a black ghost with a torn hem and two pale hollow eyes. The same body serves every kind, at different sizes.
function ghost(c:Ctx,f:Foe,t:number,r:number,eye:string,rim:string){
 const rise=f.born>0?f.born/40:0,bob=Math.sin(t*3+f.e)*3
 c.save();c.translate(f.x,f.y+bob+rise*r*1.4);c.globalAlpha=(1-rise)*.96
 if(f.k===BRUTE||f.k===CAPTAIN){if(f.st===1)c.translate(Math.sin(t*70)*3,0)}
 glow(c,0,0,r*2.1,rim+'55')
 c.beginPath();c.arc(0,-r*.2,r,pi,0)
 const hem=r*1.25,teeth=5
 c.lineTo(r,hem*.6)
 for(let k=0;k<teeth;k++){
  const x0=r-(k+.5)*2*r/teeth,x1=r-(k+1)*2*r/teeth,sway=Math.sin(t*5+k*1.7+f.e)*r*.12
  c.quadraticCurveTo(x0+sway,hem*(k%2?.72:1.08),x1,hem*.62)
 }
 c.closePath()
 c.fillStyle=f.hit>0?'#5a4a86':'#0a0612';c.fill();c.lineWidth=2.5;c.strokeStyle=rim;c.stroke()
 const look=f.vx>0?2:f.vx<0?-2:0,mad=f.st===1&&(f.k===BRUTE||f.k===CAPTAIN)
 c.fillStyle=mad?'#ff5a6a':eye
 for(const side of [-1,1]){c.beginPath();c.ellipse(side*r*.36+look,-r*.3,r*.17,r*(mad?.14:.25),side*.25,0,2*pi);c.fill()}
 if(f.k===HOWL){c.fillStyle=eye;c.beginPath();c.ellipse(look,r*.22,r*.2,r*.3,0,0,2*pi);c.fill()}
 if(f.k===BRUTE||f.k===CAPTAIN||f.k===KING){
  // Horns for the big ones, a crown of them for the king.
  c.fillStyle=f.k===KING?'#ff7ab0':rim
  const horns=f.k===KING?[-.8,-.4,0,.4,.8]:[-.7,.7]
  for(const h of horns){c.beginPath();c.moveTo(h*r-r*.14,-r*1.05+Math.abs(h)*r*.3);c.lineTo(h*r*1.25,-r*(f.k===KING?1.75-Math.abs(h)*.4:1.6));c.lineTo(h*r+r*.14,-r*1.05+Math.abs(h)*r*.3);c.fill()}
  c.fillStyle='#0a0612';c.strokeStyle=eye;c.lineWidth=2;c.beginPath();c.moveTo(-r*.4,r*.2);c.lineTo(-r*.2,r*.36);c.lineTo(0,r*.2);c.lineTo(r*.2,r*.36);c.lineTo(r*.4,r*.2);c.stroke()
 }
 c.restore()
}
function beggle(c:Ctx,f:Foe,t:number,fat:boolean){
 const r=fat?22:17,flap=Math.sin(t*22+f.e)*.7,rise=f.born>0?f.born/40:0
 c.save();c.translate(f.x,f.y);c.globalAlpha=1-rise
 const body=f.hit>0?'#7a8fb0':fat?'#1d3a2e':'#1a2540',skin=fat?'#3f7a52':'#3a5a8a'
 for(const side of [-1,1]){
  c.save();c.scale(side,1);c.rotate(-.3+flap)
  c.beginPath();c.moveTo(r*.5,-2);c.lineTo(r*2.3,-r*.9);c.lineTo(r*2,-r*.1);c.lineTo(r*1.6,r*.25);c.lineTo(r*1.2,-r*.05);c.lineTo(r*.9,r*.4);c.closePath()
  c.fillStyle=skin;c.fill();c.strokeStyle='#060a16';c.lineWidth=2;c.stroke();c.restore()
 }
 for(const side of [-1,1]){c.beginPath();c.moveTo(side*r*.3,-r*.7);c.lineTo(side*r*.95,-r*1.7);c.lineTo(side*r*.8,-r*.5);c.fillStyle=body;c.fill();c.stroke()}
 c.beginPath();c.ellipse(0,0,r,r*(fat?1.1:.95),0,0,2*pi);c.fillStyle=body;c.fill();c.strokeStyle='#060a16';c.lineWidth=2.5;c.stroke()
 c.fillStyle='#ffe27a';for(const side of [-1,1]){c.beginPath();c.ellipse(side*r*.38,-r*.18,r*.2,r*.26,0,0,2*pi);c.fill()}
 c.fillStyle='#060a16';for(const side of [-1,1])c.fillRect(side*r*.38-1.5,-r*.3,3,r*.34)
 c.fillStyle='#fff';c.beginPath();c.moveTo(-5,r*.35);c.lineTo(-2,r*.7);c.lineTo(1,r*.35);c.lineTo(4,r*.7);c.lineTo(7,r*.35);c.fill()
 c.restore()
}
// What each champion fights with, drawn in the hand and moved by the blow. a runs from 0 at rest through the strike back to 0.
function weapon(c:Ctx,kind:number,a:number,t:number,col:string){
 const INK='#0a0f24',line=(pts:number[],w:number,colour:string)=>{c.strokeStyle=colour;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);c.stroke()}
 const both=(pts:number[],w:number,colour:string)=>{line(pts,w+4,INK);line(pts,w,colour)}
 const hit=Math.sin(Math.min(1,a)*pi)
 if(kind===0){
  // Ember knives: one in each hand, cutting in turn.
  const blade=(x:number,y:number,turn:number)=>{c.save();c.translate(x,y);c.rotate(turn);both([0,0,6,0],3,'#8a5a2a');c.fillStyle=INK;c.beginPath();c.moveTo(4,-5);c.lineTo(25,0);c.lineTo(4,5);c.fill();c.fillStyle='#ffe2a0';c.beginPath();c.moveTo(7,-2.5);c.lineTo(21,0);c.lineTo(7,2.5);c.fill();c.restore()}
  blade(10+hit*14,-24,a?-.9+Math.min(1,a*1.7)*1.5:.5)
  blade(-2+hit*8,-30,a?.7-Math.min(1,a*1.7)*1.3:-2.2)
 }else if(kind===1){
  // Forge hammer: carried on the shoulder, brought over and down.
  const swing=a?-2.3+Math.min(1,a*1.6)*3.3:-2.05+Math.sin(t*2)*.04
  c.save();c.translate(6,-34);c.rotate(swing)
  both([0,0,34,0],4,'#8a5a2a')
  c.fillStyle=INK;c.fillRect(27,-15,22,30);c.fillStyle='#8a94a8';c.fillRect(29,-13,18,26);c.fillStyle='#dfe6f2';c.fillRect(29,-13,18,5);c.fillStyle=col;c.fillRect(35,-4,6,8)
  c.restore()
 }else if(kind===2){
  // Sun staff: brought down in front of him, with a flare at its head.
  staff(c,15,-22,a?-.35+Math.min(1,a*1.7)*1.5:.06+Math.sin(t*2)*.03)
  if(a){glow(c,30+hit*26,-40,30+hit*30,'#ffe27acc');c.fillStyle='#fff6c8';c.fillRect(26+hit*26-hit*4,-44-hit*4,8+hit*8,8+hit*8)}
 }else if(kind===3){
  // Tide wand: a flick of the wrist with a drop of water at the tip.
  c.save();c.translate(12,-26);c.rotate(a?-1.1+Math.min(1,a*1.8)*1.5:-.5+Math.sin(t*2.4)*.06)
  both([0,0,20,0],3,'#96eef2')
  c.fillStyle=INK;c.beginPath();c.arc(23,0,6.5,0,2*pi);c.fill();c.fillStyle='#defff9';c.beginPath();c.arc(23,0,4.5,0,2*pi);c.fill()
  if(a)glow(c,23,0,18,'#55eeff99')
  c.restore()
 }else{
  // Reef cutlass: a curved sword brought down from the shoulder.
  const swing=a?-2+Math.min(1,a*1.6)*2.9:-1.2+Math.sin(t*2)*.04
  c.save();c.translate(8,-32);c.rotate(swing)
  both([0,0,9,0],4,'#c98a2e');both([9,-6,9,6],3,'#ffe298')
  c.fillStyle=INK;c.beginPath();c.moveTo(9,-5);c.quadraticCurveTo(30,-9,43,-1);c.quadraticCurveTo(30,7,9,5);c.fill()
  c.fillStyle='#dfe9ff';c.beginPath();c.moveTo(12,-2.5);c.quadraticCurveTo(29,-5.5,38,-1);c.quadraticCurveTo(29,3.5,12,2.5);c.fill()
  c.restore()
 }
}
// Where the near hand is while a blow goes from 0 to 1. It has to match weapon above.
function grip(kind:number,a:number):[number,number]{
 const hit=Math.sin(Math.min(1,a)*pi)
 return kind===0?[12+hit*14,-24]:kind===1?[8,-33]:kind===2?[15,-22]:kind===3?[13,-26]:[10,-32]
}
// Remembered from the last frame for each player, to catch a landing and to space out puffs of dust.
const wasUp:boolean[]=[],landed:number[]=[],dusted:number[]=[],hearts:number[]=[],struck:number[]=[],fell:number[]=[],weight:number[]=[]
function champion(c:Ctx,h:number,x:number,y:number,face:number,t:number,pose:object,alpha=1){
 const [seat,skin]=heroWho[h]
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(face,1);c.globalAlpha=alpha
 hero(c,seat,skin,seat,t,pose);c.restore()
}
// A creature is one picture. Drawing it in strips lets parts of it move on their own:
// 'cloak' sways the hem, 'root' sways the head of something planted, 'flap' beats what sticks out to the sides, 'tail' ripples what trails behind.
function warp(c:Ctx,im:HTMLImageElement,x:number,y:number,wd:number,h:number,mode:string,t:number,amt:number){
 const pixels=pixelSprite(im),n=16,iw=pixels.width,ih=pixels.height
 c.imageSmoothingEnabled=false
 if(!amt||!mode){c.drawImage(pixels,x,y,wd,h);return}
 for(let k=0;k<n;k++){
  const u=k/(n-1)
  if(mode==='cloak'||mode==='root'){
   const pull=mode==='cloak'?Math.pow(u,1.7):Math.pow(1-u,1.5),off=Math.sin(t*4.2-u*3.4)*amt*pull
   c.drawImage(pixels,0,k*ih/n,iw,ih/n+1,x+Math.round(off),y+k*h/n,wd,h/n+1)
  }else{
   const side=Math.abs(u-.5)*2,off=mode==='flap'?Math.sin(t)*amt*side*side:Math.sin(t*9-u*5)*amt*(1-u)
   c.drawImage(pixels,k*iw/n,0,iw/n+1,ih,x+k*wd/n,y+Math.round(off),wd/n+1,h)
  }
 }
}
// Per kind: which picture, how tall it is drawn and how far its middle sits above the foe's own point.
const pic=['ren','wisp','brute','howler','beggle','gnasher','','brute','morrath','warden','bloom','imp'],tall=[100,54,164,112,78,84,0,200,360,104,112,84],lift=[0,0,22,6,0,14,0,30,0,12,16,42]
// How far each rush carries, so the marks on the ground tell the truth.
const lane:Record<number,number>={[REN]:200,[WISP]:150,[BRUTE]:265,[CAPTAIN]:265,[WARDEN]:200,[GNASH]:230,[TRAITOR]:250}
// The warning before an attack: a red mark over the head, a ring that closes on the body as the moment comes, and arrows along the path of a rush.
function warning(c:Ctx,f:Foe,t:number,top:number){
 const th=threat(f)
 if(!th)return
 const r=radius(f.k),p=th.p,mid=f.y-(f.k===TRAITOR||f.k===IMP?28:0)
 c.save();c.lineCap='round';c.lineJoin='round'
 if(th.how==='dash'&&lane[f.k]){
  const low=f.k===REN||f.k===WISP,dx=low?f.ax:Math.sign(f.ax)||1,dy=low?f.ay:0
  c.save();c.translate(f.x,mid);c.rotate(Math.atan2(dy,dx))
  for(let at=r+22,k=0;at<lane[f.k];at+=30,k++){
   const lit=at/lane[f.k]<p
   for(const [w,col] of [[8,'#12030a'],[4,lit?'#ff4a5a':'#ff9aa4']] as [number,string][]){c.globalAlpha=lit?.95:.35;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(at-7,-10);c.lineTo(at+3,0);c.lineTo(at-7,10);c.stroke()}
  }
  c.restore()
 }
 if(th.how==='slam'){
  // His claws are coming down: the ground under him lights up to where the waves start.
  c.globalAlpha=.3+.6*p;c.fillStyle='#ff4a5a';c.fillRect(f.x-150*p,f.gy-7,300*p,7)
  c.strokeStyle='#ff4a5a';c.lineWidth=4;for(const side of [-1,1]){c.beginPath();c.moveTo(f.x+side*(150*p+8),f.gy-20);c.lineTo(f.x+side*(150*p+20),f.gy-10);c.lineTo(f.x+side*(150*p+8),f.gy);c.stroke()}
 }
 c.globalAlpha=.35+.65*p;c.strokeStyle='#ff4a5a';c.lineWidth=2+2*p;c.beginPath();c.arc(f.x,mid,r*(2.3-1.05*p)+6,0,2*pi);c.stroke()
 const pop=1+Math.max(0,.2-p)*2.5
 c.globalAlpha=1;c.translate(f.x,top-16);c.scale(pop,pop)
 c.fillStyle='#ff4a5a';c.strokeStyle='#12030a';c.lineWidth=4;c.beginPath();c.moveTo(0,-19);c.lineTo(17,11);c.lineTo(-17,11);c.closePath();c.stroke();c.fill()
 c.fillStyle='#fff';c.fillRect(-2,-9,4,11);c.fillRect(-2,4,4,4)
 c.restore()
}
// Three gold stars turning over the head: this foe is open.
function dizzy(c:Ctx,x:number,y:number,t:number){
 for(let k=0;k<3;k++){
  const a=t*5+k*2.09,sx=x+Math.cos(a)*24,sy=y+Math.sin(a)*7
  c.beginPath();for(let q=0;q<10;q++){const rr=q%2?3:7;c.lineTo(sx+Math.sin(q*pi/5)*rr,sy-Math.cos(q*pi/5)*rr)}
  c.closePath();c.fillStyle='#ffd24a';c.strokeStyle='#3a2408';c.lineWidth=2;c.stroke();c.fill()
 }
}
// The Warden's guard as a plate of light on the side that stops blows. It is faint on the walk, bright once raised, and gone while it stands open.
function guardArc(c:Ctx,f:Foe,t:number){
 if(f.k!==WARDEN||f.st===2||f.born>0||f.z>0)return
 const up=f.st===3?Math.min(1,f.t/14):f.st===1?1:0,r=radius(WARDEN)+20+up*6,wide=.8+up*.4
 c.save();c.translate(f.x,f.y-8);c.scale(f.ax<0?-1:1,1);c.lineCap='round'
 for(const [w,col,al] of [[13,'#0a1428',.7],[7,'#bfe0ff',.55+up*.45],[2,'#ffffff',up]] as [number,string,number][]){c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,-wide,wide);c.stroke()}
 if(f.st===3){const a=-wide+2*wide*((f.t/36)%1);glow(c,Math.cos(a)*r,Math.sin(a)*r,18,'#ffffffcc')}
 c.restore()
}
function foe(c:Ctx,s:S,f:Foe,t:number){
 const r=radius(f.k)
 if(f.k===TRAITOR){
  // The traitor keeps a champion's shape under a cloak of shadow.
  const sag=isOpen(f)
  glow(c,f.x,f.y-30,74,threat(f)?'#ff3a4a77':sag?'#ffe9a066':'#7a2cff66')
  champion(c,s.tr,f.x+(f.hit>0?Math.sin(f.hit*2.4)*4:0),f.y,f.ax<0?-1:1,t,sag?{lean:.3,sy:.9}:{dx:1},f.born>0?1-f.born/70:1)
  for(let k=0;k<5;k++){const a=t*2+k*1.26;c.fillStyle='#0a0612cc';c.beginPath();c.arc(f.x+Math.cos(a)*32,f.y-30+Math.sin(a*1.3)*30,5,0,2*pi);c.fill()}
  if(sag)dizzy(c,f.x,f.y-86,t)
  warning(c,f,t,f.y-90)
  return
 }
 const im=art[pic[f.k]]
 if(!im?.naturalWidth){
  if(f.k===BEG)beggle(c,f,t,false)
  else ghost(c,f,t,r,f.k===KING?'#ff9ac8':f.k===WISP?'#d8c8ff':'#efe8ff',f.k===KING?'#ff4a9a':f.k===CAPTAIN?'#c060ff':'#7a5cff')
 }else{
  const h=tall[f.k],wd=h*im.naturalWidth/im.naturalHeight,rise=f.born>0?Math.min(1,f.born/40):0
  const flies=f.k===BEG,rooted=f.k===BLOOM||f.k===GNASH||f.k===IMP,bob=rooted?0:Math.sin(t*(flies?9:3)+f.e)*(f.k===KING?9:flies?5:4)
  const warn=!!threat(f),shut=f.k===BLOOM&&f.st===0,rolling=f.k===GNASH&&f.st===2,open=isOpen(f),sag=open&&(f.k===WARDEN||f.k===REN||f.k===BRUTE||f.k===CAPTAIN||f.k===GNASH),stun=f.k===KING&&f.st===2
  // A red light before it strikes, a pale one while it stands open.
  glow(c,f.x,f.y,r*2.3,warn?'#ff3a4a77':open?'#ffe9a055':f.k===KING?'#ff4a9a40':'#7a5cff3a')
  c.save()
  c.translate(f.x+(warn?Math.sin(t*70)*3:0),f.y-lift[f.k]+bob+rise*h*.35)
  c.globalAlpha=1-rise*.92
  if(f.k!==KING)c.scale(f.ax<0?-1:1,1)
  if((f.k===REN||f.k===WISP)&&f.st===2)c.scale(1.22,.86)
  // A blow squashes it and knocks the shape about for a moment.
  if(f.hit>0){const h=f.hit/8;c.translate(Math.sin(f.hit*2.4)*4,0);c.scale(1+.13*h,1-.13*h)}
  if(warn)c.scale(1.08,1.08)
  if(sag||stun)c.rotate(stun?.22:.3)
  if(rolling)c.rotate(t*14*(f.ax<0?1:-1))
  if(shut)c.scale(.9,.8)
  if(flies)c.rotate(Math.sin(t*9+f.e)*.1)
  const tint=f.hit>0?'brightness(2.6) ':shut?'brightness(.55) ':'',hue=f.k===CAPTAIN?'hue-rotate(-52deg) saturate(1.5)':f.k===BEG&&f.st===2?'saturate(1.6) brightness(1.2)':''
  if(tint||hue)c.filter=(tint+hue).trim()
  // Every kind breathes. Hems sway, wings beat, stems lean, tails ripple, and a rush leaves two fading copies behind it.
  const breath=Math.sin(t*2.2+f.e)*.022,rush=((f.k===REN||f.k===WISP)&&f.st===2)||((f.k===BRUTE||f.k===CAPTAIN||f.k===WARDEN)&&(f.k===WARDEN?f.st===1:f.st===2))||(f.k===BEG&&f.st===1)
  const hop=f.k===IMP?Math.max(-.14,Math.min(.16,-f.vy*.018)):0,bloom=f.k===BLOOM&&f.st===1?f.t/24:1
  c.scale((1+breath-hop*.7)*(.82+.18*bloom),(1-breath+hop)*(.82+.18*bloom))
  const mode=f.k===WISP?'tail':f.k===BEG?'flap':f.k===BLOOM||f.k===IMP?'root':f.k===GNASH?'':'cloak'
  const amt=f.k===BEG?10:f.k===WISP?5:f.k===BLOOM?(shut?2:7):f.k===IMP?3:f.k===KING?9:f.k===BRUTE||f.k===CAPTAIN?4:6
  if(rush)for(const k of [2,1]){c.globalAlpha*=.3;c.imageSmoothingEnabled=false;c.drawImage(pixelSprite(im),-wd/2-18*k,-h/2,wd,h);c.globalAlpha/=.3}
  warp(c,im,-wd/2,-h/2,wd,h,mode,f.k===BEG?t*(f.st===1?34:22)+f.e:t+f.e,rolling?0:amt)
  c.restore()
  // A Beggle flying off with coins shows what it took.
  if(f.k===BEG&&f.st===2){c.fillStyle='#ffd24a';c.beginPath();c.arc(f.x,f.y+30,8,0,2*pi);c.fill();c.strokeStyle='#8a5a10';c.lineWidth=2;c.stroke()}
 }
 if(f.k===KING&&f.st===1){
  c.save();c.strokeStyle='#ff9ac8';c.lineWidth=5;c.globalAlpha=.6+Math.sin(t*8)*.2;c.beginPath();c.arc(f.x,f.y,r*1.9,0,2*pi);c.stroke()
  c.fillStyle='#ff4a9a22';c.fill();c.restore()
 }
{
  const top=f.y-lift[f.k]-tall[f.k]/2-14
  // Frozen or dazed: a ring of pale light holds it where it is.
  if(f.z>0){glow(c,f.x,f.y,r*2,'#9ff6ff44');c.save();c.globalAlpha=.6+.3*Math.sin(t*9);c.strokeStyle='#dffcff';c.lineWidth=3;c.setLineDash([8,7]);c.beginPath();c.arc(f.x,f.y-lift[f.k]*.4,r+13,t,t+2*pi);c.stroke();c.restore()}
  guardArc(c,f,t)
  // Diving Beggles and empty-handed casters are open too, but only the dazed ones see stars.
  if(isOpen(f)&&f.k!==BEG&&f.k!==HOWL&&f.k!==IMP)dizzy(c,f.x,top,t)
  warning(c,f,t,top)
 }
 if(f.k!==KING&&f.k!==CAPTAIN&&f.hp<f.max&&f.max>3){
  const top=f.y-lift[f.k]-tall[f.k]/2-12
  c.fillStyle='#04071acc';c.fillRect(f.x-22,top,44,6);c.fillStyle='#ff7a8a';c.fillRect(f.x-21,top+1,42*Math.max(0,f.hp)/f.max,4)
 }
}
function shot(c:Ctx,b:Shot,t:number){
 const a=Math.atan2(b.vy,b.vx)
 c.save();c.translate(b.x,b.y)
 if(b.big)c.scale(1.6,1.6)
 if(b.k===14){glow(c,0,0,30,'#ff8a3a88');c.fillStyle='#1a1210';c.beginPath();c.arc(0,0,10,0,2*pi);c.fill();c.strokeStyle='#ff8a3a';c.lineWidth=3;c.stroke();c.fillStyle='#ffe27a';c.fillRect(-2,-16,4,7)}
 else if(b.k===13){
  // A wave running along the ground.
  c.scale(b.vx<0?-1:1,1);glow(c,0,0,34,'#b070ff88');c.fillStyle='#1a0a2a';c.strokeStyle='#d0a0ff';c.lineWidth=2.5
  c.beginPath();c.moveTo(-26,10);c.quadraticCurveTo(-6,-34,22,-8);c.quadraticCurveTo(8,-4,10,10);c.closePath();c.fill();c.stroke()
 }else if(b.k===2){glow(c,0,0,34,'#ffd166aa');c.fillStyle='#fff6c8';c.beginPath();c.arc(0,0,11,0,2*pi);c.fill()}
 else if(b.k===3){c.strokeStyle='#9ff6ff';c.lineWidth=3;c.beginPath();c.arc(0,0,11,0,2*pi);c.stroke();c.fillStyle='#55eeff44';c.fill();c.fillStyle='#fff';c.fillRect(-5,-6,3,3)}
 else if(b.k===10){glow(c,0,0,26,'#9a4cffaa');c.fillStyle='#12081e';c.beginPath();c.arc(0,0,9,0,2*pi);c.fill();c.strokeStyle='#d0a0ff';c.lineWidth=2;c.stroke()}
 else if(b.k===11){c.rotate(t*6);c.fillStyle='#16101e';c.strokeStyle='#b9a0ff';c.lineWidth=2;c.beginPath();for(let k=0;k<8;k++){const r=k%2?6:13;c.lineTo(Math.cos(k*pi/4)*r,Math.sin(k*pi/4)*r)}c.closePath();c.fill();c.stroke()}
 else{
  c.rotate(a)
  const dark=b.k===12,long=b.k===4?34:24
  c.strokeStyle=dark?'#b070ff':b.k===4?'#dfe9ff':'#ffd9a0';c.lineWidth=b.k===4?4:3;c.beginPath();c.moveTo(-long,0);c.lineTo(4,0);c.stroke()
  c.fillStyle=dark?'#1a0a2a':b.k===0||b.k===5?'#ff8a3a':'#9fd0ff';c.beginPath();c.moveTo(10,0);c.lineTo(0,-5);c.lineTo(0,5);c.fill()
  if(b.k===0||b.k===5)glow(c,4,0,16,'#ff8a3a88')
 }
 c.restore()
}
// Pim and his stall look the same on every stage, so players know a shop when they see one.
function stall(c:Ctx,x:number,y:number,t:number){
 if(art.stall?.naturalWidth&&art.pim?.naturalWidth){
  glow(c,x+10,y-80,170,'#ffd98a2e')
  put(c,'stall',x+16,y,176);put(c,'pim',x-124,y+Math.sin(t*2.4)*1.5,98)
  return
 }
 c.save();c.translate(x,y)
 glow(c,0,-70,150,'#ffd98a33')
 c.fillStyle='#3a2416';c.fillRect(-80,-58,160,46);c.fillStyle='#5a3a22';c.fillRect(-84,-62,168,8)
 c.fillStyle='#1a1008';for(const w of [-56,56]){c.beginPath();c.arc(w,-8,16,0,2*pi);c.fill();c.strokeStyle='#c89a5a';c.lineWidth=3;c.stroke()}
 c.fillStyle='#2a1a10';c.fillRect(-78,-150,6,92);c.fillRect(72,-150,6,92)
 for(let k=0;k<6;k++){c.fillStyle=k%2?'#ffd98a':'#1f3a6a';c.beginPath();c.moveTo(-90+k*30,-150);c.lineTo(-60+k*30,-150);c.lineTo(-64+k*30,-122);c.quadraticCurveTo(-75+k*30,-112,-86+k*30,-122);c.fill()}
 c.fillStyle='#ffd98a';c.fillRect(-92,-156,184,8)
 // Goods on the counter: a tonic, a blade and a scroll.
 c.fillStyle='#ff6a7a';c.beginPath();c.arc(-48,-72,8,0,2*pi);c.fill();c.fillStyle='#dfe9ff';c.fillRect(-12,-84,4,22);c.fillStyle='#ffe9b8';c.fillRect(26,-76,24,12)
 const sway=Math.sin(t*2)*.12
 c.save();c.translate(84,-150);c.rotate(sway);c.strokeStyle='#c89a5a';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(0,22);c.stroke();glow(c,0,34,46,'#ffcf6a99');c.fillStyle='#ffe9a0';c.fillRect(-7,22,14,18);c.strokeStyle='#5a3a22';c.strokeRect(-7,22,14,18);c.restore()
 // Pim: a small hooded peddler under a pack twice his size.
 const px=-118,bob=Math.sin(t*2.4)*1.5
 c.fillStyle='#6a4a2a';c.beginPath();c.roundRect(px-30,-92+bob,36,56,8);c.fill();c.strokeStyle='#1a1008';c.lineWidth=2.5;c.stroke()
 c.fillStyle='#ffd98a';c.fillRect(px-26,-70+bob,28,5)
 c.fillStyle='#2a4a3a';c.beginPath();c.moveTo(px-12,0);c.lineTo(px-16,-44+bob);c.quadraticCurveTo(px+2,-78+bob,px+22,-44+bob);c.lineTo(px+20,0);c.closePath();c.fill();c.stroke()
 c.fillStyle='#0a0f1e';c.beginPath();c.ellipse(px+5,-42+bob,11,10,0,0,2*pi);c.fill()
 c.fillStyle='#ffe9b8';c.fillRect(px,-45+bob,4,5);c.fillRect(px+8,-45+bob,4,5)
 c.restore()
}
// Traps, barricades and things to find: spikes, fire vents, swinging blades, loose stones, crates, springs, hearts and wells.
function traps(c:Ctx,s:S,t:number,lo:number,hi:number,rock:string[]){
 const w=world(s),see=(x:number)=>x>lo&&x<hi
 const slab=(x:number,y:number,wd:number,lip:string)=>{c.fillStyle=rock[2];c.fillRect(x+4,y+6,wd-8,12);c.fillStyle=rock[0];c.fillRect(x,y,wd,12);c.fillStyle=lip;c.fillRect(x,y,wd,5)}
 // Islands that slide, with the rail they run on, and ledges that fall away.
 for(const m of w.movers){
  const x=moverX(m,s.t),y=moverY(m,s.t)
  if(!see(x))continue
  // The rail it runs on: along the ground for an island, up the rock for a lift.
  c.fillStyle='#8fd0ff33'
  if(m[6]){c.fillRect(m[0]+m[2]/2-2,m[1]-m[6],4,m[6]+14);for(let yy=m[1]-m[6];yy<m[1];yy+=46)c.fillRect(m[0]+m[2]/2-9,yy,18,3)}
  else c.fillRect(m[0]+m[2]/2,m[1]+14,m[3],3)
  slab(x,y,m[2],'#8fd0ff');glow(c,x+m[2]/2,y+10,46,'#8fd0ff33')
 }
 w.crumbles.forEach((cr,j)=>{
  const v=s.crumb[j]
  if(!see(cr[0])||v>CRUMBLE[0])return
  const x=cr[0]+(v?Math.sin(v*1.9)*2.5:0)
  slab(x,cr[1],cr[2],v?'#ff7a5a':'#ffb07a')
  c.strokeStyle=rock[2];c.lineWidth=2;c.beginPath();for(let k=1;k<4;k++){c.moveTo(x+k*cr[2]/4,cr[1]+1);c.lineTo(x+k*cr[2]/4-5,cr[1]+11)}c.stroke()
 })
 // Rope posts and the bridges thrown from them.
 w.ropes.forEach(([px,py,x0,x1,y],j)=>{
  if(!see(px)&&!see(x1))return
  c.fillStyle='#5a3a22';c.fillRect(px-5,py-46,10,46);c.fillStyle='#c89a5a';c.beginPath();c.arc(px,py-48,9,0,2*pi);c.fill()
  if(s.ropes[j]){
   c.strokeStyle='#c89a5a';c.lineWidth=3;c.beginPath();c.moveTo(px,py-44);c.lineTo(x0,y-2);c.lineTo(x1,y-2);c.stroke()
   c.fillStyle='#6a4a2a';for(let x=x0+4;x<x1-10;x+=22)c.fillRect(x,y,16,7)
  }else{c.strokeStyle='#c89a5a';c.lineWidth=3;c.beginPath();c.arc(px+9,py-24,8,0,2*pi);c.stroke()}
 })
 // Plates glow when someone stands on them.
 for(const [x,y] of w.plates){
  if(!see(x))continue
  const on=s.p.some(p=>!p.dead&&!p.away&&p.g&&Math.abs(p.x-x)<42&&Math.abs(p.y-y)<3)
  if(on)glow(c,x,y-6,70,'#8dffb066')
  c.fillStyle='#2a2440';c.fillRect(x-40,y-9,80,9);c.fillStyle=on?'#8dffb0':'#ffd98a';c.fillRect(x-34,y-(on?5:11),68,on?5:6)
 }
 // Dart boards on their rails.
 w.targets.forEach((tg,j)=>{
  if(!see(tg[0]))return
  const y=targetY(tg,s.t),done=s.targets[j]
  c.fillStyle='#8a80a855';c.fillRect(tg[0]-2,tg[1]-tg[2]-26,4,tg[2]*2+52)
  if(done)glow(c,tg[0],y,56,'#8dffb066')
  for(const [r,col] of [[26,'#fff1cb'],[18,done?'#3aa870':'#c83a4a'],[10,'#fff1cb'],[4,done?'#3aa870':'#c83a4a']] as [number,string][]){c.fillStyle=col;c.beginPath();c.arc(tg[0],y,r,0,2*pi);c.fill()}
  c.strokeStyle='#0a0f24';c.lineWidth=2.5;c.beginPath();c.arc(tg[0],y,26,0,2*pi);c.stroke()
 })
 // The key: gold, turning slowly, hard to miss.
 w.keys.forEach(([x,y],j)=>{
  if(!see(x)||s.keys[j])return
  const by=y+Math.sin(t*3)*5
  glow(c,x,by,70,'#ffd24a66')
  c.strokeStyle='#0a0f24';c.lineWidth=7;c.lineCap='round'
  for(const col of ['#0a0f24','#ffd24a']){c.strokeStyle=col;c.lineWidth=col==='#ffd24a'?4:8;c.beginPath();c.arc(x-12,by,9,0,2*pi);c.moveTo(x-3,by);c.lineTo(x+20,by);c.moveTo(x+12,by);c.lineTo(x+12,by+9);c.moveTo(x+19,by);c.lineTo(x+19,by+7);c.stroke()}
 })
 // Cave bats sweep back and forth. Burning ground left by a coal.
 for(const b of w.bats){
  const x=batX(b,s.t)
  if(!see(x))continue
  const dir=Math.cos((s.t+b[4])/b[3]*6.283)<0?-1:1
  const im=art.bat
  if(im?.naturalWidth){const h=46,wd=h*im.naturalWidth/im.naturalHeight;c.save();c.translate(x,b[1]+Math.sin(t*7+b[4])*4);c.scale(dir,1);warp(c,im,-wd/2,-h/2,wd,h,'flap',t*26+b[4],8);c.restore()}
  else{c.fillStyle='#1a2540';c.beginPath();c.arc(x,b[1],14,0,2*pi);c.fill()}
 }
 for(const [x,y,left] of s.fires){
  if(!see(x))continue
  glow(c,x,y-14,60,'#ff7a2a55')
  for(let k=0;k<4;k++){const f=((t*2+k*.27)%1),a=Math.min(1,left/20);c.fillStyle=k%2?'#ff8a3a':'#ffe27a';c.globalAlpha=a;c.beginPath();c.ellipse(x-22+k*15+Math.sin(t*9+k)*3,y-6-f*22,9*(1-f)+3,14*(1-f)+4,0,0,2*pi);c.fill()}
  c.globalAlpha=1
 }
 for(const [x,y] of w.wells)if(see(x))put(c,'well',x,y+6,168)
 for(const [x,y,wd] of w.spikes)if(see(x)&&!put(c,'spikes',x+wd/2,y+5,wd*.46)){c.fillStyle='#b8c0d8';for(let k=0;k<5;k++){c.beginPath();c.moveTo(x+k*wd/5,y);c.lineTo(x+(k+.5)*wd/5,y-30);c.lineTo(x+(k+1)*wd/5,y);c.fill()}}
 for(const [x,y,ph] of w.jets){
  if(!see(x))continue
  const at=(s.t+ph)%JET[0],on=at<JET[1],soon=at>JET[0]-34
  c.fillStyle='#1a1210';c.fillRect(x-22,y-8,44,8);c.fillStyle=on||soon?'#ff8a3a':'#5a3a2a';c.fillRect(x-14,y-11,28,4)
  if(soon)for(let k=0;k<4;k++){c.fillStyle='#ffd24a';c.fillRect(x-10+((s.t*7+k*13)%20),y-14-((s.t*3+k*9)%22),3,3)}
  if(on){
   const tallness=150*Math.min(1,at/8,(JET[1]-at)/8)
   const g=c.createLinearGradient(0,y-tallness,0,y);g.addColorStop(0,'#ff3a1a00');g.addColorStop(.35,'#ff6a2acc');g.addColorStop(1,'#fff0a0');c.fillStyle=g
   c.beginPath();c.moveTo(x-20,y-8);c.quadraticCurveTo(x-26+Math.sin(t*30)*5,y-tallness*.6,x+Math.sin(t*23)*6,y-tallness);c.quadraticCurveTo(x+26+Math.sin(t*27)*5,y-tallness*.6,x+20,y-8);c.fill()
   glow(c,x,y-60,90,'#ff7a2a44')
  }
 }
 for(const b of w.blades){
  if(!see(b[0]))continue
  const [bx,by,a]=bladeAt(b,s.t),im=art.blade
  c.fillStyle='#2a2440';c.fillRect(b[0]-12,b[1]-8,24,10)
  if(im?.naturalWidth){
   const h=b[2]+34,wd=h*im.naturalWidth/im.naturalHeight
   c.save();c.translate(b[0],b[1]);c.rotate(-a);c.imageSmoothingEnabled=true;c.drawImage(im,-wd/2,0,wd,h);c.restore()
  }else{c.strokeStyle='#8a80a8';c.lineWidth=4;c.beginPath();c.moveTo(b[0],b[1]);c.lineTo(bx,by);c.stroke();c.fillStyle='#dfe9ff';c.beginPath();c.arc(bx,by,30,0,pi);c.fill()}
 }
 w.drops.forEach((d,j)=>{
  const st=s.drops[j]
  if(!see(d[0])||st<0)return
  const y=st>0?dropY(d,st):d[1],shake=st>0&&st<=26?Math.sin(st*2.4)*3:0
  c.fillStyle='#3a3552';c.strokeStyle='#0a0f24';c.lineWidth=2.5
  c.beginPath();c.moveTo(d[0]-22+shake,y);c.lineTo(d[0]+22+shake,y);c.lineTo(d[0]+8+shake,y+34);c.lineTo(d[0]+shake,y+58);c.lineTo(d[0]-10+shake,y+30);c.closePath();c.fill();c.stroke()
 })
 w.crates.forEach(([x,y,hp],j)=>{
  if(!see(x)||!s.crates[j])return
  const tile=CRATE[1]/2
  if(!put(c,'crate',x+4,y,tile+6)||!put(c,'crate',x+4,y-tile,tile+6)){c.fillStyle='#6a4a2a';c.fillRect(x-CRATE[0]/2,y-CRATE[1],CRATE[0],CRATE[1])}
  if(s.crates[j]<hp){c.fillStyle='#04071acc';c.fillRect(x-30,y-CRATE[1]-16,60,7);c.fillStyle='#ffd98a';c.fillRect(x-29,y-CRATE[1]-15,58*s.crates[j]/hp,5)}
 })
 for(const [x,y] of w.pads)if(see(x)&&!put(c,'pad',x,y+3,44)){c.fillStyle='#c89a5a';c.fillRect(x-28,y-12,56,12)}
 w.gems.forEach(([x,y],j)=>{
  if(!see(x)||s.gems[j])return
  const bob=Math.sin(t*3+x)*6
  glow(c,x,y+bob,60,'#ff5a7255')
  if(!put(c,'heart',x,y+24+bob,48))heart(c,x,y+bob,true)
 })
}
function props(c:Ctx,s:S,t:number,rock:string[]){
 const w=world(s),lo=s.cam-200,hi=s.cam+1480
 traps(c,s,t,lo,hi,rock)
 // The camp at the end: a fire and a banner.
 if(w.exit>lo&&w.exit<hi){
  const x=w.exit,y=w.exitY
  glow(c,x,y-30,170,'#ffb05a55')
  c.fillStyle='#3a2416';c.fillRect(x-26,y-8,52,8);c.fillRect(x+66,y-150,6,150)
  c.fillStyle='#ffd98a';c.beginPath();c.moveTo(x+72,y-150);c.lineTo(x+122+Math.sin(t*3)*5,y-132);c.lineTo(x+72,y-112);c.fill()
  for(let k=0;k<3;k++){const f=(t*1.6+k*.33)%1;c.fillStyle=k?'#ff8a3a':'#ffe27a';c.beginPath();c.ellipse(x+Math.sin(t*5+k*2)*6,y-12-f*34,12*(1-f),18*(1-f),0,0,2*pi);c.fill()}
 }
 if(w.shop>lo&&w.shop<hi)stall(c,w.shop,w.shopY,t)
 w.levers.forEach(([x,y],j)=>{
  if(x<lo||x>hi)return
  c.fillStyle='#3a3246';c.fillRect(x-18,y-10,36,10)
  c.save();c.translate(x,y-8);c.rotate(s.levers[j]?.7:-.7);c.strokeStyle='#ffd98a';c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,-40);c.stroke();c.fillStyle=s.levers[j]?'#8dffb0':'#ff7a8a';c.beginPath();c.arc(0,-42,8,0,2*pi);c.fill();c.restore()
 })
 w.runes.forEach((group,j)=>group.stones.forEach(([x,y],k)=>{
  if(x<lo||x>hi)return
  const v=s.runes[j][k],lit=v!==0,part=v<0?1:v/group.T
  if(lit)glow(c,x,y-36,70,(v<0?'#ffe27a':'#7cf8ff')+'77')
  c.strokeStyle=lit?(v<0?'#ffe27a':'#7cf8ff'):'#5a6488';c.lineWidth=3
  if(put(c,'rune',x,y,82)){if(lit){c.beginPath();c.moveTo(x-9,y-52);c.lineTo(x+11,y-40);c.lineTo(x-9,y-28);c.closePath();c.stroke()}}
  else{
   c.fillStyle=rock[2];c.beginPath();c.moveTo(x-20,y);c.lineTo(x-22,y-52);c.quadraticCurveTo(x,y-78,x+22,y-52);c.lineTo(x+20,y);c.closePath();c.fill();c.stroke()
   c.beginPath();c.moveTo(x,y-58);c.lineTo(x-9,y-34);c.lineTo(x+9,y-34);c.closePath();c.moveTo(x,y-34);c.lineTo(x,y-14);c.stroke()
  }
  if(v>0){c.fillStyle='#04071acc';c.fillRect(x-22,y-92,44,6);c.fillStyle='#7cf8ff';c.fillRect(x-21,y-91,42*part,4)}
 }))
 w.cages.forEach((cage,j)=>{
  const {x,y}=cage
  if(x<lo||x>hi)return
  const open=!s.cages[j],ox=open?96:0,hop=open?-Math.abs(Math.sin(t*6))*8:0
  // Whoever is held: Old Tobin with his bell, or two valley folk.
  if(!put(c,cage.kind==='tobin'?'tobin':'folk',x+ox,y+hop,cage.kind==='tobin'?84:78)){c.fillStyle='#c8905a';c.beginPath();c.arc(x+ox,y-22+hop,18,0,2*pi);c.fill()}
  if(!open){
   if(!put(c,'cage',x,y+4,124)){c.strokeStyle='#8a80a8';c.lineWidth=4;c.beginPath();for(let k=-2;k<=2;k++){c.moveTo(x+k*20,y);c.lineTo(x+k*20,y-104)}c.stroke()}
   c.fillStyle='#04071acc';c.fillRect(x-40,y-142,80,8);c.fillStyle='#ffd98a';c.fillRect(x-39,y-141,78*s.cages[j]/cage.hp,6)
  }else put(c,'cage',x-10,y+4,124,1,.28)
 })
 w.gates.forEach((g,j)=>{
  if(g.x<lo||g.x>hi||s.gates[j]>=60)return
  // A door stands from the ground to the rock above it. It sinks out of sight as it opens.
  const up=s.gates[j]/60,tall=g.y1-g.y0
  c.save();c.beginPath();c.rect(g.x-40,g.y0,120,tall+2);c.clip()
  if(g.need){
   // A stone door with the mark of what opens it: stones, lever, key, plates or dart boards.
   c.globalAlpha=1-up*.5;c.translate(g.x,g.y0+up*tall)
   c.fillStyle=rock[0];c.fillRect(-6,0,52,tall);c.fillStyle=rock[2];c.fillRect(-6,0,5,tall);c.fillRect(41,0,5,tall)
   c.fillStyle='#ffd98a';for(let yy=tall-70;yy>0;yy-=120)c.fillRect(-6,yy,52,6)
   glow(c,20,tall-170,80,'#ffd98a33');c.fillStyle='#0a0f24';c.beginPath();c.arc(20,tall-170,22,0,2*pi);c.fill();c.strokeStyle='#ffd98a';c.lineWidth=3;c.stroke()
   c.fillStyle='#ffd98a';c.font='900 22px "Space Grotesk Variable",sans-serif';c.textAlign='center';fill(c,['','✦','⇅','⚷','▣','◎'][g.need],20,tall-162)
   c.restore();return
  }
  c.globalAlpha=1-up*.5;c.translate(g.x+20,g.y0+up*tall)
  glow(c,0,tall-240,120,'#7a5cff33')
  c.fillStyle='#0a0612';c.strokeStyle='#7a5cff';c.lineWidth=2.5
  c.beginPath();c.moveTo(-20,-4)
  for(let yy=-4;yy<tall;yy+=44){c.lineTo(-30+Math.sin(yy+t*2)*3,yy+22);c.lineTo(-18,yy+44)}
  c.lineTo(18,tall+40)
  for(let yy=tall+40;yy>-4;yy-=44){c.lineTo(30+Math.sin(yy+t*2)*3,yy-22);c.lineTo(18,yy-44)}
  c.closePath();c.fill();c.stroke()
  c.fillStyle='#efe8ff';for(let yy=tall-110;yy>20;yy-=150){c.beginPath();c.ellipse(-6,yy,3,6,0,0,2*pi);c.ellipse(7,yy,3,6,0,0,2*pi);c.fill()}
  c.restore()
 })
}
function heart(c:Ctx,x:number,y:number,full:boolean){
 c.beginPath();c.moveTo(x,y+5);c.bezierCurveTo(x-11,y-5,x-5,y-11,x,y-4);c.bezierCurveTo(x+5,y-11,x+11,y-5,x,y+5)
 c.fillStyle=full?'#ff5a72':'#1a2238';c.fill();c.strokeStyle=full?'#ffc0c8':'#46536e';c.lineWidth=1.5;c.stroke()
}
function wrap(c:Ctx,text:string,max:number){
 const out:string[]=[];let line=''
 for(const word of translate(text).split(' ')){const next=line?line+' '+word:word;if(measure(c,next).width>max&&line){out.push(line);line=word}else line=next}
 out.push(line);return out
}
// A few grey motes kicked up from the ground.
function puff(v:View,x:number,y:number,count:number){
 if(v.sparks.length>SPARKS-40)count=Math.ceil(count/3)
 for(let k=0;k<count;k++)v.sparks.push({x:x+(Math.random()-.5)*18,y:y-2,vx:(Math.random()-.5)*2.6,vy:-Math.random()*1.4,t:0,life:14+Math.random()*10,col:'#c9d3e6',r:3+Math.random()*3,back:true})
}
// Particles are drawn in two passes: weather and dust behind the champions, sparks from blows in front.
function motes(c:Ctx,v:View,back:boolean,t:number){
 c.lineCap='round'
 for(const k of v.sparks){
  if(!!k.back!==back)continue
  const u=k.t/k.life
  c.globalAlpha=Math.max(0,Math.min(1,k.k?Math.min(u*8,(1-u)*3):1-u))*(k.a??1)
  c.fillStyle=k.col
  if(k.k===1){c.beginPath();c.arc(k.x,k.y,k.r,0,2*pi);c.fill();c.globalAlpha*=.26;c.beginPath();c.arc(k.x,k.y,k.r*2.8,0,2*pi);c.fill()}
  else if(k.k===2){c.strokeStyle=k.col;c.lineWidth=k.r;c.beginPath();c.moveTo(k.x,k.y);c.lineTo(k.x-k.vx*2.6,k.y-k.vy*2.6);c.stroke()}
  else if(k.k===3){const sway=Math.sin(t*2.2+k.life)*6;c.fillRect(k.x+sway-k.r/2,k.y-k.r/2,k.r,k.r*.7)}
  else c.fillRect(k.x-k.r/2,k.y-k.r/2,k.r,k.r)
 }
 c.globalAlpha=1
}
// How high and how low the road of a stage goes, for the height gauge.
const spans=new WeakMap<object,[number,number]>()
function span(s:S){
 const w=world(s),hit=spans.get(w)
 if(hit)return hit
 const ys=[w.spawn[1],w.exitY,w.shopY,...w.encs.map(e=>e.gy),...w.gates.map(g=>g.y1)],out:[number,number]=[Math.min(...ys),Math.max(...ys)]
 spans.set(w,out);return out
}
// Metres climbed before each stage begins, so the height shown keeps growing all the way up the mountain.
let climbed:number[]|null=null
export function heightOf(lv:number,y:number){
 if(!climbed){climbed=[0];for(let k=0;k<STAGES-1;k++){const w=build(k,1,0);climbed.push(climbed[k]+(w.spawn[1]-w.exitY)/4)}}
 return Math.max(0,Math.round(climbed[lv]+(600-y)/4))
}
// Tile only the visible section so long Story levels stay inexpensive to draw.
function stone(c:Ctx,x:number,y:number,width:number,height:number,rock:string[],cam:number,cy:number){
 const [body,lip,dark]=rock
 const left=Math.max(x,cam-8),right=Math.min(x+width,cam+1288)
 const top=Math.max(y,cy-8),bottom=Math.min(y+height,cy+728)
 if(left>=right||top>=bottom)return
 c.save()
 c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip()
 c.fillStyle=body;c.fillRect(left,top,right-left,bottom-top)
 const firstRow=Math.max(0,Math.floor((top-y)/24))
 for(let row=firstRow;y+row*24<bottom;row++){
  const yy=y+row*24,offset=row%2?27:0
  const firstCol=Math.floor((left-x-offset)/54)
  for(let col=firstCol;x+offset+col*54<right;col++){
   const xx=x+offset+col*54
   c.fillStyle=dark;c.fillRect(xx,yy,54,24)
   c.fillStyle=body;c.fillRect(xx+2,yy+2,50,20)
   c.fillStyle='#ffffff14';c.fillRect(xx+3,yy+2,47,2)
   c.fillStyle='#00000030';c.fillRect(xx+4,yy+18,45,3)
   if((row+col)%3===0){c.fillStyle='#ffffff12';c.fillRect(xx+9,yy+8,12,2)}
  }
 }
 if(y>=cy-8&&y<=cy+728){
  c.fillStyle=dark;c.fillRect(x,y,width,10)
  c.fillStyle=lip;c.fillRect(x,y,width,4)
  c.fillStyle='#ffffff55';c.fillRect(x,y,width,1)
  for(let xx=x+12;xx<x+width;xx+=46){
   if(xx<left-20||xx>right)continue
   c.fillStyle=lip;c.fillRect(xx,y+4,14,3)
  }
 }
 c.restore()
}
export function drawQuest(c:Ctx,s:S,v:View,now:number){
 const t=now/1000,st=stages[s.lv],w=world(s),cam=Math.round(s.cam),cy=Math.round(v.cy)
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false
 c.fillStyle='#060a18';c.fillRect(0,0,1280,720)
 const [src,top,part]=files[st.bg],im=art[src]
 if(im?.naturalWidth){
  // The painting is wider than the screen and slides slowly as the party walks.
  const sh=im.naturalHeight*part
  const scale=Math.max(1640/im.naturalWidth,800/sh)
  const dw=im.naturalWidth*scale,dh=sh*scale,room=dw-1280
  const offset=Math.min(1,Math.max(0,(cam-w.x0)/Math.max(1,w.w-w.x0-1280)))
  const backgroundY=(720-dh)/2-Math.max(-24,Math.min(24,cy*.04))
  c.drawImage(im,0,im.naturalHeight*top,im.naturalWidth,sh,-room*offset,backgroundY,dw,dh)
 }
 c.save();c.globalAlpha=s.lv===5?.8:.62;c.fillStyle=st.tint;c.fillRect(0,0,1280,720);c.restore()
 const shade=c.createLinearGradient(0,380,0,720);shade.addColorStop(0,'#04071800');shade.addColorStop(1,'#04071877');c.fillStyle=shade;c.fillRect(0,380,1280,340)
 c.save()
 if(v.shake>0)c.translate(Math.sin(now/13)*v.shake,Math.cos(now/17)*v.shake)
 c.translate(-cam,-cy)
 // Under a roof it is dark: caves and tunnels are shaded before the rock is drawn around them.
 for(const [x0,x1,y] of w.roofs)if(x1>cam&&x0<cam+1280){c.fillStyle='#03061aa8';c.fillRect(x0,y,x1-x0,under(w,(x0+x1)/2,y+20)-y)}
 // The face of the mountain behind every raised shelf, so the road is seen to wind up one wall of rock.
 for(const [x0,y,wd] of w.faces){
  const l=Math.max(x0,cam-8),r=Math.min(x0+wd,cam+1288),top=Math.max(y,cy-8)
  if(l>=r||top>=cy+728)continue
  // It is rock in shadow, not a blank wall: the painting behind still shows through, darkly, and courses of stone run across it.
  c.globalAlpha=w.cave?.94:.8;c.fillStyle=st.rock[2];c.fillRect(l,top,r-l,cy+728-top);c.globalAlpha=1
  c.fillStyle='#00000044';c.fillRect(l,top,r-l,Math.min(30,cy+728-top))
  for(let yy=Math.ceil((top-y)/72)*72+y;yy<cy+728;yy+=72){
   const odd=Math.round((yy-y)/72)%2
   c.fillStyle='#00000030';c.fillRect(l,yy,r-l,3)
   for(let xx=Math.floor(l/180)*180+(odd?90:0);xx<r;xx+=180){
    if(xx>=l)c.fillRect(xx,yy,3,72)
    const a=Math.max(l,xx+14),b=Math.min(r,xx+14+((xx*7+yy)%3?70:118))
    if(b>a){c.fillStyle=st.rock[1]+'14';c.fillRect(a,yy+8,b-a,3);c.fillStyle='#00000030'}
   }
  }
 }
 for(const [x0,y,wd,ht] of w.solids){
  stone(c,x0,y,wd,ht,st.rock,cam,cy)
 }
 for(const [x,y,wd] of w.ledges){
  stone(c,x,y,wd,18,st.rock,cam,cy)
 }
 props(c,s,t,st.rock)
 motes(c,v,true,t)
 for(const coin of s.coins){
  if(coin.x<cam-20||coin.x>cam+1300)continue
  const spin=Math.abs(Math.cos(t*4+coin.x*.02))
  c.fillStyle='#ffd24a';c.beginPath();c.ellipse(coin.x,coin.y,2+9*spin,11,0,0,2*pi);c.fill();c.strokeStyle='#8a5a10';c.lineWidth=2;c.stroke()
  c.fillStyle='#fff6c8';c.fillRect(coin.x-2*spin,coin.y-6,3*spin,5)
 }
 for(const f of s.foes)if(f.x>cam-160&&f.x<cam+1440)foe(c,s,f,t)
 s.p.forEach((p,i)=>{
  if(p.away)return
  const col=heroTint[p.h]
  if(p.dead){
   // A fallen champion fades into rising lights. A small lantern marks the place.
   const f=Math.min(1,p.dead/150)
   if(f<1)champion(c,p.h,p.x,p.y-f*14,p.f,t,{},(1-f)*.9)
   for(let k=0;k<7;k++){const u=((p.dead/90)+k/7)%1;c.fillStyle=col;c.globalAlpha=(1-u)*f;c.fillRect(p.x-20+k*6+Math.sin(u*9+k)*6,p.y-u*150,4,4)}
   c.globalAlpha=f;glow(c,p.x,p.y-14,40,col+'66');c.fillStyle=col;c.fillRect(p.x-5,p.y-20,10,14);c.fillStyle='#1a1008';c.fillRect(p.x-7,p.y-24,14,4);c.fillRect(p.x-7,p.y-6,14,4);c.globalAlpha=1
   return
  }
  const blink=p.inv>0&&Math.floor(p.inv/5)%2===0
  if(p.ward>0){c.strokeStyle='#e6dcc0';c.lineWidth=3;c.beginPath();c.arc(p.x,p.y-28,40,0,2*pi);c.stroke();if(p.ward>1){c.beginPath();c.arc(p.x,p.y-28,46,0,2*pi);c.stroke()}}
  if(p.h===2&&p.abt>0){
   // Sun shield: a dome of light around Sol. It opens fast and flickers in its last second.
   const grow=Math.min(1,(300-p.abt)/9),a=p.abt<60?.4+.3*Math.sin(now/36):.85,R=DOME*grow
   c.save();c.translate(p.x,p.y-12);c.globalAlpha=a
   const g=c.createRadialGradient(0,0,R*.5,0,0,R);g.addColorStop(0,'#ffd16600');g.addColorStop(.86,'#ffd16626');g.addColorStop(1,'#fff1b8a0')
   c.fillStyle=g;c.beginPath();c.arc(0,0,R,0,2*pi);c.fill()
   c.strokeStyle='#fff6c8';c.lineWidth=3;c.beginPath();c.arc(0,0,R,0,2*pi);c.stroke()
   c.lineWidth=6;c.globalAlpha=a*.5;for(let k=0;k<5;k++){const q=now/620+k*1.257;c.beginPath();c.arc(0,0,R,q,q+.4);c.stroke()}
   c.restore()
  }
  const dashing=p.h===0&&p.abt>0
  // The pose comes from what the champion is doing right now.
  // A lost heart is seen by comparing with the last frame, so the flinch plays for a hit and not for the safe moments after a restart.
  if(p.hp<(hearts[i]??p.hp))struck[i]=now
  hearts[i]=p.hp
  const running=p.g&&Math.abs(p.vx)>.6,blow=p.sw>0?1-p.sw/10:0,strike=Math.sin(blow*pi),flinch=Math.max(0,1-(now-(struck[i]||-9999))/340),heavy=p.sw>0&&now-(v.swung[i]||-9999)<260,bounce=Math.max(0,1-(now-(v.recoil[i]||-9999))/220)
  // A long drop lands harder than a hop: a deeper squash, more dust and a small thump of the screen.
  if(!p.g)fell[i]=Math.max(p.vy,0)
  if(p.g&&wasUp[i]){landed[i]=now;weight[i]=Math.min(1,(fell[i]||0)/14);puff(v,p.x,p.y,4+Math.round(weight[i]*10));if(weight[i]>.95)v.shake=Math.max(v.shake,2.5)}
  wasUp[i]=!p.g
  const squash=Math.max(0,1-(now-(landed[i]||-999))/170)*(.55+.75*(weight[i]||0))
  if(running&&now-(dusted[i]||0)>130){dusted[i]=now;puff(v,p.x-p.f*10,p.y,2)}
  const rolling=p.roll>0
  c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(p.f,1);c.globalAlpha=blink?.45:1
  // The roll is drawn tucked and turning, with two fading copies behind it.
  if(rolling)for(const k of [2,1]){c.globalAlpha=.16*k;c.save();c.translate(-k*16,0);hero(c,heroWho[p.h][0],heroWho[p.h][1],heroWho[p.h][0],t+i,{ground:true,spin:(1-(p.roll+k*2)/14)*6.283,sx:.86,sy:.86});c.restore();c.globalAlpha=blink?.45:1}
  // White for an instant when a heart goes, so the hit is seen even in a crowd.
  // Cinder's dash: a streak of fire with three burning copies behind her.
  if(dashing){
   for(const k of [3,2,1]){c.globalAlpha=.14*(4-k);c.save();c.translate(-k*24,0);c.filter='brightness(1.7) saturate(2.2)';hero(c,heroWho[p.h][0],heroWho[p.h][1],heroWho[p.h][0],t+i,{dx:1,lean:.5,sx:1.12,sy:.9});c.restore()}
   c.globalAlpha=1;const fl=c.createLinearGradient(-150,0,10,0);fl.addColorStop(0,'#ff6a2a00');fl.addColorStop(1,'#ffd98acc');c.fillStyle=fl;c.fillRect(-150,-46,160,34)
  }
  if(flinch>.7)c.filter='brightness(2.4) saturate(.4)'
  hero(c,heroWho[p.h][0],heroWho[p.h][1],heroWho[p.h][0],t+i,{dx:running||dashing?1:0,ground:p.g,v:dashing?0:p.vy,
   lean:(dashing?.5:0)+strike*(heavy?.36:.2)-flinch*.42-bounce*.3,push:strike*(heavy?13:7)-flinch*6-bounce*7,spin:rolling?(1-p.roll/14)*6.283:0,
   sx:(1+squash*.16)*(rolling?.86:1),sy:(1-squash*.2)*(rolling?.86:1)*(1-flinch*.1),
   mood:flinch>.2?'hurt':p.sw>0||dashing?'fierce':p.hp<2?'worried':undefined,
   ...(rolling?{}:{hand:grip(kits[p.h].kind,blow),tool:()=>weapon(c,kits[p.h].kind,blow,t+i,col)})})
  c.filter='none'
  c.restore()
  if(p.sw>0){
   const kit=kits[p.h],a=(1-p.sw/10)*2.2-1.1,heavy=kit.kind===1
   c.save();c.translate(p.x,p.y-30);c.scale(p.f,1);const third=now-(v.swung[i]||-9999)<260
   if(third)c.scale(1.28,1.28)
   c.strokeStyle=third?'#fff1cb':heavy?'#ffe2a0':col;c.lineWidth=(heavy?8:kit.kind===0?4:5)+(third?4:0);c.lineCap='round';c.globalAlpha=p.sw/10*.9
   c.beginPath();c.arc(0,0,kit.reach*.78,a-(heavy?1:.75),a);c.stroke()
   if(kit.kind===0){c.beginPath();c.arc(0,0,kit.reach*.55,-a-.6,-a);c.stroke()}
   c.restore()
  }
  if(p.whirl>0){
   // Blade storm: four blades circling at arm's length.
   c.save();c.translate(p.x,p.y-30);c.globalAlpha=Math.min(1,p.whirl/14)
   c.strokeStyle='#bfe0ff66';c.lineWidth=2;c.beginPath();c.arc(0,0,116,0,2*pi);c.stroke()
   for(let k=0;k<4;k++){c.save();c.rotate(now/90+k*pi/2);c.translate(116,0);c.fillStyle='#0a0f24';c.beginPath();c.moveTo(0,-20);c.lineTo(9,6);c.lineTo(-9,6);c.fill();c.fillStyle='#dfe9ff';c.beginPath();c.moveTo(0,-15);c.lineTo(5,4);c.lineTo(-5,4);c.fill();c.restore()}
   c.restore()
  }
  c.font='700 15px "Space Grotesk Variable",sans-serif';c.textAlign='center'
  c.fillStyle='#04071acc';const label=literal(displayName(v.names[i]||heroName[p.h])),lw=measure(c,label).width+14;c.fillRect(p.x-lw/2,p.y-98,lw,20)
  c.fillStyle=col;fill(c,label,p.x,p.y-83)
 })
 for(const b of s.shots)if(b.x>cam-40&&b.x<cam+1320){
  // What falls from above marks the ground it will strike.
  if(b.k===11){const gy=under(w,b.x,b.y),near=Math.max(.15,Math.min(1,1-(gy-b.y)/680));if(gy<9000){c.globalAlpha=.3+.6*near;c.strokeStyle='#ff4a5a';c.lineWidth=3;c.beginPath();c.ellipse(b.x,gy-3,12+16*near,5+3*near,0,0,2*pi);c.stroke();c.fillStyle='#ff4a5a44';c.fill();c.globalAlpha=1}}
  shot(c,b,t)
 }
 if(w.chase&&s.tide<w.tideEnd&&s.tide>cam-60){
  // The Hollow Tide: a wall of shadow with many weeping eyes.
  const x=s.tide,top=cy-40,bottom=cy+760
  const body=c.createLinearGradient(x-260,0,x+40,0);body.addColorStop(0,'#05030c');body.addColorStop(.8,'#0a0612f2');body.addColorStop(1,'#0a061200')
  c.fillStyle='#05030c';c.fillRect(cam-20,top,Math.max(0,x-260-cam+20),800)
  c.fillStyle=body;c.beginPath();c.moveTo(x-262,top)
  for(let y=top;y<=bottom;y+=40)c.lineTo(x+Math.sin(y*.031+t*3)*26+Math.sin(y*.11+t*5)*8,y)
  c.lineTo(x-262,bottom);c.closePath();c.fill()
  glow(c,x-10,cy+400,260,'#7a5cff30')
  for(let k=0;k<9;k++){
   const ex=x-40-(k*53%150),ey=cy+70+k*74+Math.sin(t*2+k)*10
   c.fillStyle='#d8c8ff';c.beginPath();c.ellipse(ex,ey,7,12,0,0,2*pi);c.fill();c.fillRect(ex-1.5,ey+10,3,16+Math.sin(t*4+k)*5)
  }
 }
 for(const k of v.rings){const u=k.age/260;c.globalAlpha=Math.max(0,1-u);c.strokeStyle=k.col;c.lineWidth=5*(1-u)+1;c.beginPath();c.arc(k.x,k.y,k.r*(.35+.65*Math.sqrt(u)),0,2*pi);c.stroke()}
 c.globalAlpha=1;motes(c,v,false,t)
 c.textAlign='center';c.lineJoin='round'
 for(const k of v.words){
  const u=k.age/800;c.globalAlpha=Math.min(1,(1-u)*2.5)
  c.font='900 '+Math.round(k.size*(1+Math.max(0,.18-u)*2))+'px "Space Grotesk Variable",sans-serif'
  c.strokeStyle='#04071a';c.lineWidth=6;stroke(c,k.text,k.x,k.y-u*34);c.fillStyle=k.col;fill(c,k.text,k.x,k.y-u*34)
 }
 c.globalAlpha=1
 c.restore()
 if(w.cave){
  // In the cave the light reaches only so far.
  const dark=c.createRadialGradient(640,400,220,640,400,760);dark.addColorStop(0,'#02030a00');dark.addColorStop(1,'#02030ae6');c.fillStyle=dark;c.fillRect(0,0,1280,720)
 }
 if(v.sting.age<520){
  // The edge of the screen burns on the side the blow came from. Both sides when it had none.
  const a=Math.round((1-v.sting.age/520)*170).toString(16).padStart(2,'0')
  for(const side of v.sting.side?[v.sting.side]:[-1,1]){const x=side<0?0:1280,g=c.createLinearGradient(x,0,x-side*190,0);g.addColorStop(0,'#ff2a44'+a);g.addColorStop(1,'#ff2a4400');c.fillStyle=g;c.fillRect(side<0?0:1090,0,190,720)}
 }
 hud(c,s,v,now)
}
function hud(c:Ctx,s:S,v:View,now:number){
 const st=stages[s.lv]
 c.textBaseline='alphabetic'
 s.p.forEach((p,i)=>{
  const y=16+i*46,col=heroTint[p.h],mine=v.me.includes(i)
  c.fillStyle=mine?'#081226e6':'#081226b0';c.beginPath();c.roundRect(14,y,p.sp?372:344,40,8);c.fill()
  c.strokeStyle=mine?col:col+'66';c.lineWidth=mine?2:1;c.stroke()
  c.fillStyle=col;c.font='800 16px "Space Grotesk Variable",sans-serif';c.textAlign='left'
  fill(c,literal(shortName(displayName(v.names[i]||heroName[p.h]),10)),26,y+26,96)
  if(p.away){c.fillStyle='#8fa6c2';fill(c,'away',128,y+26);return}
  for(let k=0;k<HEARTS;k++)heart(c,134+k*22,y+20,!p.dead&&k<p.hp)
  // The heart just lost swells and splits where it was.
  const gone=(now-(struck[i]||-9999))/620
  if(gone<1&&p.hp<HEARTS){
   c.save();c.globalAlpha=1-gone;c.translate(134+Math.max(0,p.hp)*22,y+20)
   for(const side of [-1,1]){c.save();c.beginPath();c.rect(side<0?-14:0,-16,14,28);c.translate(side*gone*9,gone*6);c.rotate(side*gone*.5);c.scale(1+gone*.7,1+gone*.7);c.clip();heart(c,0,0,true);c.restore()}
   c.restore()
  }
  c.fillStyle='#ffd24a';c.beginPath();c.arc(256,y+20,8,0,2*pi);c.fill();c.fillStyle='#fff1cb';c.font='800 16px "Space Grotesk Variable",sans-serif';fill(c,String(p.coins),270,y+26)
  {
   // The champion's own ability: bright with its key when ready, a filling dial and the seconds left while it comes back.
   const sk=skills[p.h],ready=!p.ab,cx=320,key=v.keys[v.me.indexOf(i)]||''
   c.fillStyle=ready?sk.col:'#24344e';c.beginPath();c.arc(cx,y+20,14,0,2*pi);c.fill()
   if(!ready){c.fillStyle=sk.col+'88';c.beginPath();c.moveTo(cx,y+20);c.arc(cx,y+20,14,-pi/2,-pi/2+2*pi*(1-p.ab/sk.cd));c.fill()}
   else if(mine){c.strokeStyle='#ffffff';c.globalAlpha=.45+.45*Math.sin(now/190);c.lineWidth=2;c.beginPath();c.arc(cx,y+20,16.5,0,2*pi);c.stroke();c.globalAlpha=1}
   c.fillStyle=ready?'#061126':'#eef4ff';c.font='900 13px "Space Grotesk Variable",sans-serif';c.textAlign='center'
   fill(c,ready?(key&&key.length<3?key:translate(sk.name)[0]):String(Math.ceil(p.ab/60)),cx,y+25);c.textAlign='left'
  }
  if(p.sp){
   // The spell button fills up again as its cooldown runs out.
   const ready=!p.scd,cx=354,total=[0,600,900,780,660][p.sp]
   c.fillStyle=ready?'#9bf7f3':'#24344e';c.beginPath();c.arc(cx,y+20,11,0,2*pi);c.fill()
   if(!ready){c.fillStyle='#9bf7f3';c.beginPath();c.moveTo(cx,y+20);c.arc(cx,y+20,11,-pi/2,-pi/2+2*pi*(1-p.scd/total));c.fill()}
   c.fillStyle='#061126';c.font='900 13px "Space Grotesk Variable",sans-serif';c.textAlign='center';fill(c,translate(spellName[p.sp])[0],cx,y+25)
  }
 })
 if(v.blame&&v.blame.age<4.6&&!s.stage){
  // What took the heart and what to do about it, right under the hearts.
  const y=22+s.p.length*46,a=Math.min(1,v.blame.age*8,(4.6-v.blame.age)*2)
  c.globalAlpha=a;c.textAlign='left'
  c.font='600 16px "Outfit Variable",sans-serif';const tw=measure(c,v.blame.tip).width
  c.font='800 16px "Space Grotesk Variable",sans-serif';const w=Math.max(tw,measure(c,v.blame.title).width)+52
  c.fillStyle='#22060ef0';c.beginPath();c.roundRect(14,y,w,54,8);c.fill();c.strokeStyle='#ff5a72';c.lineWidth=2;c.stroke()
  heart(c,34,y+22,true);c.strokeStyle='#22060e';c.lineWidth=3;c.beginPath();c.moveTo(35,y+11);c.lineTo(31,y+18);c.lineTo(37,y+22);c.lineTo(33,y+29);c.stroke()
  c.fillStyle='#ffb0bb';fill(c,v.blame.title,52,y+22)
  c.font='600 16px "Outfit Variable",sans-serif';c.fillStyle='#fff6e0';fill(c,v.blame.tip,52,y+43)
  c.globalAlpha=1
 }
 c.textAlign='right';c.font='700 16px "Space Grotesk Variable",sans-serif';c.fillStyle='#fff1cbcc'
 fill(c,'Stage '+(s.lv+1)+' of '+STAGES+'  ·  '+st.name,1264,30)
 {
  // The height gauge: the road of this stage from its lowest ground to the camp, with the party on it.
  const [hi,lo]=span(s),x=1254,y0=70,y1=236,at=(y:number)=>y1-(y1-y0)*Math.max(0,Math.min(1,(lo-y)/Math.max(1,lo-hi)))
  c.fillStyle='#fff1cb99';c.font='700 14px "Space Grotesk Variable",sans-serif';fill(c,v.height.toLocaleString('en')+' m',1264,52)
  c.fillStyle='#04071a99';c.beginPath();c.roundRect(x-7,y0-12,14,y1-y0+24,7);c.fill()
  c.fillStyle='#5a6a8a';c.fillRect(x-1,y0,2,y1-y0)
  c.fillStyle='#ffd98a';c.beginPath();c.moveTo(x-1,y0-8);c.lineTo(x-12,y0-4);c.lineTo(x-1,y0);c.fill();c.fillRect(x-1,y0-8,2,10)
  s.p.forEach(p=>{if(p.dead||p.away)return;c.fillStyle='#04071a';c.beginPath();c.arc(x,at(p.y),5.5,0,2*pi);c.fill();c.fillStyle=heroTint[p.h];c.beginPath();c.arc(x,at(p.y),4,0,2*pi);c.fill()})
 }
 const boss=s.foes.find(f=>f.k===TRAITOR||f.k===CAPTAIN||f.k===KING)
 if(boss){
  const name=boss.k===TRAITOR?heroName[s.tr]+', the traitor':foeName[boss.k]
  c.fillStyle='#04071acc';c.beginPath();c.roundRect(390,52,500,34,8);c.fill()
  c.fillStyle=boss.k===KING&&boss.st===1?'#8a80a8':'#ff4a8a';c.beginPath();c.roundRect(394,56,492*Math.max(0,boss.hp)/boss.max,26,6);c.fill()
  c.fillStyle='#fff';c.textAlign='center';c.font='800 16px "Space Grotesk Variable",sans-serif';fill(c,name+(boss.k===KING&&boss.st===1?'  ·  shielded':''),640,75)
 }
 if(v.banner&&v.banner.age<3.4){
  const a=Math.min(1,v.banner.age*3,(3.4-v.banner.age)*2)
  c.globalAlpha=a;c.textAlign='center'
  c.fillStyle='#040718b8';c.fillRect(0,236,1280,150)
  c.fillStyle='#9bf7f3';c.font='800 17px "Space Grotesk Variable",sans-serif';fill(c,banner(v.banner.top),640,272)
  c.fillStyle='#fff1cb';c.font='900 54px Cinzel,serif';fill(c,v.banner.main,640,328,1120)
  c.fillStyle='#e1ecff';c.font='500 20px "Outfit Variable",sans-serif';fill(c,v.banner.sub,640,364,1140)
  c.globalAlpha=1
 }
 // Leave room for the floating controls in screen pixels on short displays.
 // With thumbs on the screen the tools are elsewhere, and the buttons on the right need the width instead.
 const thumbs=document.body.classList.contains('thumbs'),slim=thumbs&&window.innerWidth>window.innerHeight&&!document.body.classList.contains('two')
 const dialogueBottom=720-(thumbs?24:Math.min(135,Math.max(54,Math.ceil(720*60/window.innerHeight))))
 const wide=slim?730:880,middle=slim?600:640
 if(v.line){
  c.font='600 23px "Outfit Variable",sans-serif'
  const lines=wrap(c,v.line.text,wide-60),h=58+lines.length*30,y=dialogueBottom-h
  c.fillStyle='#040a1cee';c.beginPath();c.roundRect(200,y,wide,h,12);c.fill();c.strokeStyle=v.line.col;c.lineWidth=2;c.stroke()
  c.textAlign=arabic?'right':'left';c.fillStyle=v.line.col;c.font='800 15px "Space Grotesk Variable",sans-serif';fill(c,v.line.name.toUpperCase(),arabic?174+wide:226,y+28)
  c.fillStyle='#fff6e0';c.font='600 23px "Outfit Variable",sans-serif'
  lines.forEach((l,k)=>fill(c,l,arabic?174+wide:226,y+58+k*30,wide-52))
 }else if(v.hint){
  c.font='700 18px "Outfit Variable",sans-serif';c.textAlign='center'
  const lines=wrap(c,v.hint,slim?660:1000)
  const width=Math.min(1036,Math.max(...lines.map(line=>measure(c,line).width))+36)
  const height=18+lines.length*24,y=dialogueBottom-height
  c.fillStyle='#040a1cd9';c.beginPath();c.roundRect(middle-width/2,y,width,height,12);c.fill()
  c.fillStyle='#ffe9b8';lines.forEach((line,index)=>fill(c,line,middle,y+26+index*24))
 }
 if(s.stage===2){
  c.fillStyle='#040718'+(Math.min(200,s.st*2)).toString(16).padStart(2,'0');c.fillRect(0,0,1280,720)
  c.textAlign='center';c.fillStyle='#ff9ab0';c.font='900 50px Cinzel,serif';fill(c,v.tide?'The Tide caught you':'All have fallen',640,330)
  c.fillStyle='#e1ecff';c.font='500 22px "Outfit Variable",sans-serif';fill(c,'The road waits. You wake at the last camp.',640,372)
  const last=v.tide?'It never stops. Keep moving, and leave the fights behind.':v.blame?v.blame.title+'. '+v.blame.tip:''
  if(last){c.fillStyle='#ffd98a';c.font='600 20px "Outfit Variable",sans-serif';fill(c,last,640,412)}
 }
 if(v.flash>0){c.fillStyle='#ffffff'+Math.round(Math.min(1,v.flash)*120).toString(16).padStart(2,'0');c.fillRect(0,0,1280,720)}
}

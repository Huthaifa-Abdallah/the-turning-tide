// The main screen's picture and the menus' portraits, both made from the champions' own sprites.
// The picture: the Ember Court's forge on the left, the Tide Choir's flooded temple on the right, and the champions
// crowded in front of them, each side stacked so the ones behind look over the shoulders of the ones in front.
import {hero,type Pose} from '../heroes.ts'
import {backdrop,loadArt} from '../comic.ts'
import {CHAMPIONS,LOOKS,OUTFITS,sideOf} from '../cast.ts'
import {body,stand} from '../arena/rig.ts'
import {drawStill} from '../arena/figure.ts'
import {suitOf} from '../arena/suits.ts'
type Ctx=CanvasRenderingContext2D
const pi=Math.PI,rnd=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
const EMBER='#ff7a3c',TIDE='#4fe0f5'

// ---- portraits ----------------------------------------------------------------------------------------------
// One sheet with every look, champions across and outfits down. The stylesheet shows it through --faces.
export function paintFaces(){
 const cell=144,s=2.16,cv=document.createElement('canvas');cv.width=cell*CHAMPIONS;cv.height=cell*OUTFITS
 const c=cv.getContext('2d')!
 for(let code=0;code<LOOKS;code++){
  const x=code%CHAMPIONS*cell,y=Math.floor(code/CHAMPIONS)*cell,suit=suitOf(code),side=sideOf(code)
  c.save();c.beginPath();c.rect(x,y,cell,cell);c.clip()
  // A flat disc behind the head, in the outfit's own dark colour.
  c.fillStyle=side?'#0e2c4f':'#46161f';c.fillRect(x,y,cell,cell)
  c.globalAlpha=.9;c.fillStyle=suit.shade;c.beginPath();c.arc(x+cell/2,y+cell*.56,cell*.44,0,2*pi);c.fill()
  c.globalAlpha=.35;c.fillStyle=suit.light;c.beginPath();c.arc(x+cell/2,y+cell*.56,cell*.36,0,2*pi);c.fill()
  c.globalAlpha=1
  c.translate(x+cell/2-4,y+cell/2+43*s);c.scale(s,s)
  const b=body({id:0,skin:code,x:0,y:0,angle:0});stand(b,{state:'idle',t:1.3});drawStill(c,b)
  c.restore()
 }
 document.documentElement.style.setProperty('--faces','url('+cv.toDataURL('image/webp',.92)+')')
}

// ---- the crowd ----------------------------------------------------------------------------------------------
// One champion in the picture: who, where their feet are (as parts of the width and the ground line), how large,
// how far back (0 front, 1 middle, 2 back) and how they hold themselves.
type Spot={seat:number,skin:number,x:number,y:number,s:number,depth:number,pose:Pose,bob:number}
let cv:HTMLCanvasElement|null=null,back:HTMLCanvasElement|null=null,bufs:HTMLCanvasElement[]=[],sized='',ready=false,drawn=false
function layout(w:number,h:number):{spots:Spot[],ground:number,unit:number}{
 const tall=w/h<1.2
 if(tall){
  // A phone held upright: the picture is a band under the title, and everybody shares one pile across it.
  const ground=w*(w<=600?.57:.52),unit=w/118
  const at=(seat:number,skin:number,x:number,y:number,s:number,depth:number,pose:Pose={}):Spot=>({seat,skin,x:w*x,y:ground-w*y,s:unit*s,depth,pose,bob:seat*3+skin})
  return {ground,unit,spots:[
   at(0,3,.09,.235,.42,2),at(1,3,.91,.235,.42,2),
   at(0,2,.29,.21,.45,2),at(1,2,.71,.21,.45,2),
   at(0,1,.13,.07,.5,1,{lean:-.05}),at(1,1,.87,.07,.5,1,{lean:-.05}),
   at(0,0,.38,0,.58,0,{lean:.07}),at(1,0,.62,0,.58,0,{lean:.07})]}
 }
 // A wide screen: the menu holds the middle, so each court piles up on its own side of it.
 const ground=Math.min(h*.985,h/2+w*.275),unit=Math.min(h/112,w/170)
 const at=(seat:number,skin:number,x:number,y:number,s:number,depth:number,pose:Pose={}):Spot=>({seat,skin,x:seat?w-w*x:w*x,y:ground-unit*y,s:unit*s,depth,pose,bob:seat*3+skin})
 return {ground,unit,spots:[0,1].flatMap(seat=>[
  at(seat,3,.045,47,.56,2),
  at(seat,2,.245,41,.58,2),
  at(seat,1,.105,21,.68,1,{lean:-.03}),
  at(seat,0,.195,-3,.8,0,{lean:.05})])}
}
// The two homes meet on a slanted seam down the middle. Painted once per size, then reused every frame.
function scenery(w:number,h:number,dpr:number){
 back??=document.createElement('canvas');back.width=cv!.width;back.height=cv!.height
 const c=back.getContext('2d')!;c.setTransform(dpr,0,0,dpr,0,0);c.imageSmoothingEnabled=true
 const top=w*.56,foot=w*.44
 c.save();c.beginPath();c.moveTo(0,0);c.lineTo(top,0);c.lineTo(foot,h);c.lineTo(0,h);c.closePath();c.clip()
 backdrop(c,'forge',0,0,Math.max(top,foot)+2,h,[.3,.5,1]);c.restore()
 c.save();c.beginPath();c.moveTo(top,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(foot,h);c.closePath();c.clip()
 backdrop(c,'garden',Math.min(top,foot)-2,0,w-Math.min(top,foot)+2,h,[.7,.45,1]);c.restore()
 // Night over both, deepest in the middle where the menu sits and along the bottom.
 c.fillStyle='#06070d73';c.fillRect(0,0,w,h)
 const {unit,ground}=layout(w,h),tall=w/h<1.2,ly=ground-unit*46
 glow(c,tall?w*.25:w*.16,ly,unit*(tall?46:78),EMBER+'66')
 glow(c,tall?w*.75:w*.84,ly,unit*(tall?46:78),TIDE+'55')
 const mid=c.createLinearGradient(0,0,w,0)
 mid.addColorStop(0,'#06070d00');mid.addColorStop(.3,'#06070d00');mid.addColorStop(.5,'#06070dc4');mid.addColorStop(.7,'#06070d00');mid.addColorStop(1,'#06070d00')
 c.fillStyle=mid;c.fillRect(0,0,w,h)
 const low=c.createLinearGradient(0,h*.6,0,h);low.addColorStop(0,'#06070d00');low.addColorStop(1,'#06070dd9');c.fillStyle=low;c.fillRect(0,0,w,h)
 // The seam itself: a hot edge on the fire side, a cold one on the water side.
 for(const [dx,col,wd] of [[-3,EMBER+'aa',5],[3,TIDE+'aa',5],[0,'#fff6e0',1.5]] as [number,string,number][]){
  c.beginPath();c.moveTo(top+dx,0);c.lineTo(foot+dx,h);c.strokeStyle=col;c.lineWidth=wd;c.stroke()
 }
}
function glow(c:Ctx,x:number,y:number,r:number,col:string){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
// Draws the picture for time t (seconds). Call it every frame while the main screen shows, or once when nothing moves.
export function paintCrowd(t:number,moving:boolean){
 cv??=document.querySelector<HTMLCanvasElement>('#crowd')
 if(!cv)return
 if(!ready){void loadArt().then(()=>{ready=true;sized=''});ready=true}
 const box=cv.getBoundingClientRect(),w=Math.round(box.width),h=Math.round(box.height),dpr=Math.min(2,devicePixelRatio||1,1920/Math.max(w,h,1))
 if(!w||!h)return
 const key=w+'x'+h+'@'+dpr
 if(key!==sized){sized=key;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);scenery(w,h,dpr);drawn=false}
 if(!moving&&drawn)return
 drawn=true
 const c=cv.getContext('2d')!,{spots,ground,unit}=layout(w,h),tall=w/h<1.2
 c.setTransform(1,0,0,1,0,0);c.drawImage(back!,0,0);c.setTransform(dpr,0,0,dpr,0,0)
 // Light behind each court: a furnace glow and a cold one.
 const fx=tall?w*.25:w*.16,wx=tall?w*.75:w*.84
 // Sparks rise behind the fire court, drops and bubbles drift behind the water court.
 for(let k=0;k<(tall?18:34);k++){
  const fire=k%2===0,f=(t*(.09+rnd(k)*.08)+rnd(k+40))%1,side=fire?fx:wx,span=unit*(tall?40:62)
  const x=side+(rnd(k+9)-.5)*2*span+Math.sin(t*1.3+k)*unit*2,y=ground-f*unit*(tall?56:104),r=Math.max(1.5,unit*(.35+rnd(k+3)*.5))*(1-f*.5)
  c.globalAlpha=Math.min(1,f*6)*(1-f)*.95
  if(fire){c.fillStyle=k%6===0?'#fff0c2':k%4===0?'#ffc46b':EMBER;c.fillRect(Math.round(x),Math.round(y),Math.round(r),Math.round(r))}
  else{c.strokeStyle=k%5===1?'#e6feff':TIDE;c.lineWidth=Math.max(1,unit*.12);c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke()}
 }
 c.globalAlpha=1
 // The champions, back row first. Each is drawn on its own sheet so the ones further back can be dimmed whole.
 const order=spots.map((_,k)=>k).sort((a,b)=>spots[b].depth-spots[a].depth)
 for(const k of order){
  // Each champion gets a sheet of their own at a fixed size, scaled when it goes on the picture.
  const p=spots[k],s=3,bw=120*s,bh=126*s
  const o=bufs[k]??=document.createElement('canvas')
  if(o.width!==bw||o.height!==bh){o.width=bw;o.height=bh}
  const oc=o.getContext('2d')!
  oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,bw,bh)
  oc.translate(Math.round(bw/2),bh-Math.round(22*s));oc.scale(p.seat?-s:s,s)
  hero(oc,p.seat,p.skin,p.seat,t+p.bob*1.7,p.pose)
  if(p.depth){oc.setTransform(1,0,0,1,0,0);oc.globalCompositeOperation='source-atop';oc.fillStyle=p.depth>1?'#06070d70':'#06070d3d';oc.fillRect(0,0,bw,bh);oc.globalCompositeOperation='source-over'}
  const lift=moving?Math.sin(t*1.5+p.bob*2.1)*unit*.9:0
  // A soft dark shape behind the body lifts each champion off whoever stands behind.
  glow(c,p.x,p.y-p.s*30+lift,p.s*46,'#06070d8c')
  c.imageSmoothingEnabled=true
  c.drawImage(o,p.x-60*p.s,p.y+lift-104*p.s,120*p.s,126*p.s)
 }
 // Mist at their feet, so the pile sinks into the dark instead of ending on a line.
 const mist=c.createLinearGradient(0,ground-unit*9,0,ground+unit*3);mist.addColorStop(0,'#06070d00');mist.addColorStop(1,'#06070de6')
 c.fillStyle=mist;c.fillRect(0,ground-unit*9,w,h)
}

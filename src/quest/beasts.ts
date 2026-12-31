// The creatures of the road, drawn in code. Each is built from parts that move on their own: a hood that turns, arms that reach,
// a hem that streams, wings that beat, a jaw that opens. Every frame the pose is worked out again from what the creature is doing,
// so it is never one picture pushed about: it rests, comes on, winds up, strikes, and hangs spent after a miss.
// Like the champions, each is painted twice: once in ink, a little larger, and once in colour on top, so only the outline is inked.
import {threat,open,type Foe} from './sim.ts'
import {REN,WISP,BRUTE,HOWL,BEG,GNASH,CAPTAIN,KING,WARDEN,BLOOM,IMP,WORM} from './world.ts'
type Ctx=CanvasRenderingContext2D
const pi=Math.PI,INK='#0c0818',GOLD='#dba63f',GOLD2='#a06c1c',DARK='#140a28',BONE='#efe2b8'
let c:Ctx,ink=false,flash=false,robe=['#3b4690','#272e68','#5863b4']
const tone=(col:string)=>ink?INK:flash?'#ffffff':col
// Outlined shapes: a polygon, an ellipse, a box and a thick line.
function P(p:number[],col:string){
 c.beginPath();c.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.closePath()
 c.fillStyle=tone(col);c.fill();if(ink){c.strokeStyle=INK;c.lineWidth=5;c.lineJoin='round';c.stroke()}
}
// A size below nothing would stop the whole picture, so every round shape is held at nothing or more.
const R=(v:number)=>v>0?v:0
function E(x:number,y:number,rx:number,ry:number,col:string,turn=0){c.beginPath();c.ellipse(x,y,R(rx)+(ink?2.5:0),R(ry)+(ink?2.5:0),turn,0,2*pi);c.fillStyle=tone(col);c.fill()}
function B(x:number,y:number,w:number,h:number,col:string){c.fillStyle=tone(col);if(ink)c.fillRect(x-2.5,y-2.5,w+5,h+5);else c.fillRect(x,y,w,h)}
function L(p:number[],w:number,col:string){c.beginPath();c.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.lineCap='round';c.lineJoin='round';c.strokeStyle=tone(col);c.lineWidth=w+(ink?5:0);c.stroke()}
// Details, drawn in colour only.
function p(pts:number[],col:string){if(ink)return;c.beginPath();c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);c.closePath();c.fillStyle=flash?'#ffffff':col;c.fill()}
function e(x:number,y:number,rx:number,ry:number,col:string,turn=0){if(ink)return;c.beginPath();c.ellipse(x,y,R(rx),R(ry),turn,0,2*pi);c.fillStyle=flash?'#ffffff':col;c.fill()}
function b(x:number,y:number,w:number,h:number,col:string){if(ink)return;c.fillStyle=flash?'#ffffff':col;c.fillRect(x,y,w,h)}
function l(pts:number[],w:number,col:string){if(ink)return;c.beginPath();c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);c.lineCap='round';c.lineJoin='round';c.strokeStyle=flash?'#ffffff':col;c.lineWidth=w;c.stroke()}
function shine(x:number,y:number,r:number,col:string){
 if(ink||!(r>0)||!isFinite(x+y+r))return
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
const part=(x:number,y:number,turn:number,draw:()=>void,sx=1,sy=1)=>{c.save();c.translate(x,y);c.rotate(turn);c.scale(sx,sy);draw();c.restore()}
const ease=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
// What every painter is told besides the creature itself: how close its blow is, from 0 to 1, and whether it stands open.
type Mood={warn:number,open:boolean}
// The cowl every Ren wears: a peak that leans back, a gold rim round the dark where a face should be, and one large eye.
// look is where the eye turns, lid closes it from 0 to 1.
function hood(x:number,y:number,s:number,turn:number,look:number[],eye:string,lid=0,spiral=-1){
 part(x,y,turn,()=>{
  P([-17,9,-19,-8,-13,-21,-3,-27,-11,-36,4,-30,13,-21,18,-6,16,9],robe[0])
  p([-15,8,-16,-7,-10,-19,-3,-24,-9,-8,-8,8],robe[1]);p([5,-27,12,-20,16,-7,12,-16],robe[2])
  E(2,-5,12,13.5,GOLD);e(2,-5,12,13.5,GOLD2);e(1.2,-5.6,11.4,12.8,GOLD);e(2.4,-4.6,9.6,11,DARK)
  if(ink)return
  if(spiral>=0){
   // The Howler has no eye: a pale spiral turns where its face should be.
   c.strokeStyle=flash?'#fff':eye;c.lineWidth=2.4;c.lineCap='round';c.beginPath()
   for(let q=0;q<=34;q++){const a=spiral+q*.42,r=q*.26;c.lineTo(2.4+Math.cos(a)*r,-4.6+Math.sin(a)*r*1.12)}
   c.stroke();shine(2.4,-4.6,15,eye+'66');return
  }
  const shut=Math.max(0,Math.min(1,lid)),ex=2.4+look[0]*3.2,ey=-4.6+look[1]*3.2,tall=6.6*(1-shut)+.8
  shine(ex,ey,15,eye+'99');c.fillStyle=flash?'#fff':eye;c.beginPath();c.ellipse(ex,ey,5.6,tall,0,0,2*pi);c.fill()
  c.fillStyle='#ffffff';c.fillRect(ex-3.4,ey-tall*.6,2.6,2.6);c.fillStyle='#ffffffaa';c.fillRect(ex+1.2,ey+1,1.6,3.4*(1-shut))
 },s,s)
}
// The body of a Ren kind: shoulders, a long skirt, and a hem torn into strips that sway and stream behind a rush.
function skirt(w0:number,w1:number,top:number,bot:number,t:number,q:number,stream:number,n=5){
 const pts=[-w0,top,w0,top]
 for(let k=0;k<=n*2;k++){
  const u=k/(n*2),x=w1-u*2*w1,tip=k%2===1,sway=Math.sin(t*4.2+q+k*.9)*(tip?3.2:1.2)
  pts.push(x+sway-stream*(tip?16:7)*(.4+u),bot+(tip?7:-7)-stream*(tip?3:0))
 }
 P(pts,robe[0])
 p([-w0,top,-w0*.2,top,-w1*.45-stream*5,bot-9,-w1-stream*6,bot-7],robe[1]);p([w0*.5,top,w0,top,w1,bot-7,w1*.6,bot-7],robe[2])
}
// A thin dark arm in two pieces, ending in three claws. a and b are the angles of the upper and lower piece.
function arm(x:number,y:number,a:number,b2:number,len:number,grab=.5,wide=3.4){
 const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len,hx=ex+Math.cos(b2)*len,hy=ey+Math.sin(b2)*len
 L([x,y,ex,ey,hx,hy],wide,'#1c1436')
 for(const d of [-1,0,1])L([hx,hy,hx+Math.cos(b2+d*grab)*len*.55,hy+Math.sin(b2+d*grab)*len*.55],wide*.55,'#1c1436')
}
// A gold scarf: the band round the neck and a ribbon that trails behind in the wind of the creature's own going, cut to a swallow tail.
function scarf(x:number,y:number,w:number,t:number,q:number,stream:number,len=4){
 const top:number[]=[],low:number[]=[]
 for(let k=0;k<=len;k++){
  const px=x-w+2-k*(4.6+stream*7),py=y+1+k*(4.6-stream*4.2)+Math.sin(t*5+q+k*1.2)*(k*.8),half=4.2-k*.35
  top.push(px,py-half);low.unshift(px,py+half)
 }
 const ex=top[top.length-2]-6,ey=(top[top.length-1]+low[1])/2
 P([...top,ex,top[top.length-1]-1.5,ex+4,ey,ex,low[1]+1.5,...low],GOLD);l([x-w,y+3,x-w-6-stream*4,y+5-stream*2],2,GOLD2)
 P([x-w,y-4,x+w,y-5,x+w+1,y+4,x-w,y+5],GOLD);p([x-w,y+1,x+w+1,y,x+w+1,y+4,x-w,y+5],GOLD2)
}
function ren(f:Foe,t:number,m:Mood){
 const wind=f.st===1?ease(f.t/9):0,lunge=f.st===2?1:0,spent=m.open?1:0,q=f.e
 const eye=m.warn||lunge?'#ff4a6a':spent?'#8a7ab8':'#c9a2ff',dir=Math.hypot(f.ax,f.ay)||1,look=[Math.abs(f.ax)/dir,f.ay/dir]
 c.rotate(wind*-.3+lunge*.4+spent*.32);c.translate(wind*-5+lunge*7,spent*6)
 if(lunge)c.scale(1.14,.9)
 scarf(0,-13,13,t,q,lunge+wind*.3)
 // The far arm, then the body, then the near arm over it.
 const sway=Math.sin(t*2.6+q)*.16
 if(wind)arm(-7,-6,-2.5,-1.9,13,.7);else if(lunge)arm(-4,-2,-.1,.05,15,.9);else arm(-8,-4,1.5+spent*.2+sway,1.2+spent*.5+sway,12,.4)
 skirt(15,21,-14,42,t,q,lunge+wind*-.4)
 e(1,11,5.4,6.4,DARK);shine(1,11,9,m.warn?'#ff4a6a88':'#a070ff66')
 hood(0,-17,1.24,spent*.36-wind*.12,look,eye,spent*.72+(Math.sin(t*.9+q)>.985?1:0))
 if(wind)arm(9,-6,-2.2,-1.5,13,.8);else if(lunge)arm(9,-2,.05,-.08,16,1);else arm(10,-4,1.2+spent*.4-sway,.7+spent*.9-sway,12,.4)
}
function wisp(f:Foe,t:number,m:Mood){
 const flare=f.st===1?ease(f.t/8):0,dart=f.st===2?1:0,q=f.e,eye=m.warn||dart?'#ff4a6a':'#c9a2ff'
 if(dart)c.scale(1.3,.76);else if(flare)c.scale(1+flare*.22,1+flare*.22)
 // The tail: a string of beads of shadow that whips behind it, with a second light held in the middle.
 const beads:number[][]=[]
 for(let k=0;k<6;k++){const u=k/5;beads.push([-3-k*(dart?8:4.6)-flare*k*-1.4+Math.sin(t*9+q+k*.9)*(dart?.6:3.4)*u,6+k*(dart?1.5:5.6)+Math.cos(t*7+q+k)*2*u,9.5-k*1.25])}
 for(let k=5;k>=0;k--)E(beads[k][0],beads[k][1],beads[k][2],beads[k][2],k%2?'#2a2066':'#372a80')
 e(beads[2][0],beads[2][1],3.6,3.6,eye);shine(beads[2][0],beads[2][1],12,eye+'88')
 scarf(0,2,8.5,t,q,dart,3)
 hood(0,-3,.86,0,[1,.1],eye,0)
 shine(0,-6,22+flare*14,eye+(flare?'66':'22'))
}
// The big ones. The captain is a brute in the king's colours with a crown of horn.
function brute(f:Foe,t:number,m:Mood){
 const chief=f.k===CAPTAIN,shake=f.st===1?ease(f.t/8):0,charge=f.st===2?1:0,spent=f.st===3||f.z>0?1:0,q=f.e
 const step=f.st===0?Math.sin(t*6+q):0,eye=m.warn||charge?'#ff4a6a':spent?'#8a7ab8':chief?'#ff9ac8':'#c9a2ff'
 const old=robe;if(chief)robe=['#5a2c7c','#3a1a58','#8448ac']
 c.rotate(shake*-.1+charge*.24+spent*.2);c.translate(charge*8,Math.abs(step)*-4+spent*10)
 // Two lanterns on poles at its back, swinging with every step.
 for(const [x,lean] of [[-30,-.32],[32,.28]]){
  const swing=Math.sin(t*3.2+x)*.2-charge*.7+shake*Math.sin(t*40)*.2
  part(x,-66,lean,()=>{
   L([0,0,0,-48],4,'#6a5230');L([0,-48,10,-52],3,'#6a5230')
   part(10,-52,swing,()=>{l([0,0,0,8],1.6,'#8a90a8');B(-7,8,14,18,GOLD2);b(-5,10,10,13,'#3a2f5a');b(-3,12,6,9,m.warn?'#ff8aa0':'#d9b8ff');shine(0,16,20,m.warn?'#ff4a6a77':'#b070ff66');P([-9,8,0,2,9,8],GOLD)})
  })
 }
 // The far arm.
 if(spent)L([-34,-50,-46,-6,-40,40],14,robe[1]);else if(charge)L([-34,-50,-58,-34,-76,-12],14,robe[1]);else L([-34,-50,-48,-18-shake*30,-40+step*5,12-shake*46],14,robe[1])
 skirt(42,50,-66,56,t,q,charge,6)
 E(-38,-56,20,17,robe[2]);E(40,-56,20,17,robe[2]);e(-40,-52,15,11,robe[0]);e(38,-52,15,11,robe[0])
 // Chains across its chest.
 for(const [x0,y0,x1,y1] of [[-36,-44,34,8],[36,-44,-34,8]])for(let k=0;k<=8;k++){const u=k/8,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u+Math.sin(u*pi)*8;if(!ink){c.strokeStyle=flash?'#fff':k%2?'#9aa0b8':'#6a7090';c.lineWidth=2.6;c.beginPath();c.ellipse(x,y,4.6,3.2,Math.atan2(y1-y0,x1-x0),0,2*pi);c.stroke()}}
 e(0,-8,9,10,DARK);shine(0,-8,16,m.warn?'#ff4a6a88':'#a070ff66')
 hood(3,-70,1.7,spent*.3-shake*.1+Math.sin(t*2+q)*.03,[1,.25],eye,spent*.7)
 if(chief)for(const [x,h] of [[-8,20],[4,30],[17,22]])P([x-5+3,-112,x+3,-112-h,x+8,-112],'#ff7ab0')
 // The near arm and its fist.
 const fist=spent?[52,44]:charge?[-40,-4]:[46+step*-6,14-shake*58]
 const elbow=spent?[56,-4]:charge?[-12,-30]:[54,-18-shake*26]
 L([36,-50,elbow[0],elbow[1],fist[0],fist[1]],15,robe[0]);E(fist[0],fist[1],12,11,'#1c1436')
 if(spent)E(-40,44,12,11,'#1c1436')
 robe=old
}
function howler(f:Foe,t:number,m:Mood){
 const cyc=f.t%104,cast=m.warn,spent=m.open?1:0,q=f.e,eye=cast?'#ff7ab0':'#d9c8ff'
 c.translate(0,Math.sin(t*2.6+q)*2+spent*4);c.rotate(spent*.18-cast*.08)
 scarf(0,-22,12,t,q,0)
 // The far hand claws at the air while the spell gathers.
 arm(-8,-12,1.5-cast*3.2,1.1-cast*2.6+Math.sin(t*14)*cast*.2,12,.5+cast*.4)
 skirt(14,19,-22,46,t,q,0)
 e(1,6,5,6,DARK);shine(1,6,9,eye+'66')
 hood(0,-27,1.34,spent*.3,[1,0],eye,0,t*(1.4+cast*9)+q)
 // The near hand holds a hooked staff with a lantern on it, lifted high for the spell and let hang after it.
 const hx=17+cast*3,hy=-8-cast*22+spent*14
 L([10,-14,hx-2,hy+6,hx,hy],3.6,'#1c1436')
 part(hx,hy,-.12-cast*.3+spent*.5,()=>{
  L([0,16,0,-36,9,-41,13,-36],3.2,'#6a5230')
  part(13,-36,Math.sin(t*3.4+q)*.3+(cyc>80?.6:0),()=>{l([0,0,0,6],1.4,'#8a90a8');B(-6,6,12,16,GOLD2);b(-4,8,8,11,'#3a2f5a');b(-2,10,4,7,cast?'#ffb0d0':'#d9b8ff');P([-8,6,0,1,8,6],GOLD);shine(0,13,14+cast*26,(cast?'#ff7ab0':'#b070ff')+'88')})
 })
}
function warden(f:Foe,t:number,m:Mood){
 const walk=f.st===0?Math.sin(t*7+f.e):0,plant=f.st===3?ease(f.t/12):0,rush=f.st===1?1:0,spent=f.st===2||f.z>0?1:0,q=f.e,eye=m.warn||rush?'#ff4a6a':spent?'#8a7ab8':'#c9a2ff'
 c.rotate(rush*.2+spent*.22-plant*.06);c.translate(rush*6,Math.abs(walk)*-2+spent*4)
 scarf(-2,-24,12,t,q,rush)
 B(-11+walk*4,30,10,7,'#1c1436');B(3-walk*4,30,10,7,'#1c1436')
 skirt(17,22,-26,34,t,q,rush)
 E(-16,-25,10,8,robe[2]);E(17,-25,10,8,robe[2]);e(-16,-27,8,3,GOLD);e(17,-27,8,3,GOLD)
 e(0,2,5,6,DARK)
 hood(0,-31,1.3,spent*.34-plant*.08,[1,.1],eye,spent*.7)
 // The shield: carried in front, lifted and braced before the rush, and let fall to the side when the rush is spent.
 const sx=spent?-2:20+plant*4+rush*5,sy=spent?22:-2-plant*9,turn=spent?1.25:rush*.14-plant*.1
 if(!spent)L([14,-18,sx-4,sy-2],5,'#1c1436')
 part(sx,sy,turn,()=>{
  P([0,-31,15,-27,16,4,0,25,-16,4,-15,-27],GOLD);p([0,-27,11,-24,12,3,0,20],'#f0c866');p([-12,-24,0,-27,0,20,-12,3],'#c08a2c')
  e(0,-4,6.5,6.5,'#fff1b8');for(let k=0;k<8;k++){const a=k*pi/4+t*.5;l([Math.cos(a)*9,-4+Math.sin(a)*9,Math.cos(a)*12.5,-4+Math.sin(a)*12.5],2,'#fff1b8')}
  // A glint runs down it while it is being raised.
  if(plant&&!ink){const u=(f.t/36)%1;c.fillStyle='#ffffffcc';c.beginPath();c.moveTo(-12,-26+u*44);c.lineTo(12,-32+u*44);c.lineTo(12,-27+u*44);c.lineTo(-12,-21+u*44);c.fill()}
 },1+plant*.08,1+plant*.08)
 if(spent)arm(12,-14,1.3,1.6,11,.4)
}
function beggle(f:Foe,t:number,m:Mood){
 const dive=f.st===1?1:0,flee=f.st===2?1:0,shiver=m.warn,q=f.e,flap=Math.sin(t*(dive?44:30)+q)
 c.rotate(dive?.5:Math.sin(t*3+q)*.08);c.translate(shiver?Math.sin(t*70)*2*shiver:0,0)
 // Two pairs of wings, beating. Swept back in a dive.
 for(const [x,base] of [[-6,-2.3],[6,-.84]])for(const back of [1,0]){
  const turn=dive?(x<0?-2.9:-.24):base+(x<0?-1:1)*flap*(back?.5:.7)+(back?(x<0?-.3:.3):0)
  part(x,-12,turn,()=>{E(17,0,17,5.6-back,back?'#a9c8ea':'#d7ebff');l([2,0,30,0],1.2,'#8fb0d8');l([10,-3,26,-2],1,'#8fb0d8')})
 }
 // Feelers with a light at each tip.
 for(const x of [-7,7]){const bx=x*2.2+Math.sin(t*5+x)*3,by=-34+Math.cos(t*4+x)*2;L([x,-17,x*1.6,-27,bx,by],2.2,'#4a4f66');E(bx,by,3.4,3.4,'#ffe27a');shine(bx,by,9,'#ffe27a88')}
 // A round body of grey fluff.
 const fur:number[]=[];for(let k=0;k<22;k++){const a=k/22*2*pi,r=k%2?23.5:20+Math.sin(t*8+k)*.6;fur.push(Math.cos(a)*r,Math.sin(a)*r*.93)}
 P(fur,'#8b92a8');e(-3,-5,15,12,'#a4abc0');e(2,8,14,8,'#747b92')
 // Small feet, and the sack of what it has stolen.
 for(const x of [-9,7])L([x,18,x-1,25+Math.sin(t*9+x)*1.5],3,'#4a4f66')
 part(-17,13,Math.sin(t*4+q)*.25+dive*.8,()=>{E(0,9,8+flee*3,9+flee*3,'#8a5a2c');p([-5,0,5,0,3,4,-3,4],'#5a3a1c');if(flee){e(2,9,4.6,4.6,'#ffd24a');e(1,8,2,2,'#fff6c8')}})
 // The face: eyes shut in a grin until it means business.
 if(ink)return
 if(shiver||dive){e(-7,-5,4,5,'#ffe27a');e(8,-5,4,5,'#ffe27a');b(-8,-7,2.4,5,INK);b(7,-7,2.4,5,INK)}
 else{l([-11,-5,-7,-8,-3,-5],2.2,INK);l([4,-5,8,-8,12,-5],2.2,INK)}
 const gape=dive?7:3.4
 c.fillStyle=INK;c.beginPath();c.ellipse(0,5,12,gape+1.4,0,0,pi);c.fill();c.fillStyle='#ffffff';c.fillRect(-9,5,18,Math.min(4,gape));c.fillStyle=INK;for(let x=-6;x<=6;x+=4)c.fillRect(x-.6,5,1.2,4)
}
function gnasher(f:Foe,t:number,m:Mood){
 const shake=f.st===1?ease(f.t/8):0,roll=f.st===2&&!f.z,dizzy=f.st===3||f.z>0?1:0,q=f.e,heat=.5+.5*Math.sin(t*3+q)+shake
 const rock='#5d8eb0',light='#86b6d2',shade='#3d6889',lava=m.warn||roll?'#ffb347':'#ff8a3a'
 if(roll){
  // Curled up tight and rolling: only stone and the fire in its cracks.
  c.rotate(t*14)
  const rim:number[]=[];for(let k=0;k<12;k++){const a=k/12*2*pi,r=k%2?29:27;rim.push(Math.cos(a)*r,Math.sin(a)*r)}
  P(rim,rock);e(-6,-8,17,13,light);e(6,10,16,10,shade)
  for(const a of [.3,2.2,4.3]){l([Math.cos(a)*27,Math.sin(a)*27,Math.cos(a+.5)*13,Math.sin(a+.5)*13,Math.cos(a+.1)*3,Math.sin(a+.1)*3],3,lava);shine(Math.cos(a+.5)*13,Math.sin(a+.5)*13,13,lava+'66')}
  return
 }
 c.translate(shake?Math.sin(t*66)*2.2*shake:0,dizzy*3);c.rotate(dizzy*Math.sin(t*3)*.06)
 B(-17,16,12,13,shade);B(6,16,12,13,shade)
 // Fists, resting on the ground or drawn up before it rolls.
 for(const side of [-1,1])E(side*(30-shake*8),10-shake*20+dizzy*6,10,9.6,rock)
 P([-26,18,-30,-4,-24,-26,-10,-38,12,-39,25,-28,31,-6,27,18],rock)
 p([-22,-24,-10,-35,11,-36,22,-27,8,-28,-10,-27],light);p([-26,18,-29,2,-18,10,16,11,30,2,27,18],shade)
 if(!ink){
  c.lineCap='round';c.lineJoin='round'
  for(const pts of [[-24,-12,-14,-18,-9,-10],[14,-34,18,-22,27,-16],[-4,-37,0,-28]]){c.strokeStyle=flash?'#fff':lava;c.lineWidth=2.6;c.globalAlpha=.55+.45*Math.min(1,heat);c.beginPath();c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);c.stroke();c.globalAlpha=1}
 }
 // A heavy brow over two burning eyes, and a jaw full of blunt teeth.
 p([-19,-17,-2,-12,-2,-7,-19,-10],shade);p([21,-17,4,-12,4,-7,21,-10],shade)
 if(dizzy&&!ink){for(const x of [-10,12]){c.strokeStyle='#ffe27a';c.lineWidth=2;c.beginPath();for(let k=0;k<=12;k++){const a=t*6+k*.6,r=k*.36;c.lineTo(x+Math.cos(a)*r,-7+Math.sin(a)*r)}c.stroke()}}
 else{e(-10,-7,5,2.6+shake*1.4,lava);e(12,-7,5,2.6+shake*1.4,lava);shine(-10,-7,10,lava+'88');shine(12,-7,10,lava+'88')}
 const drop=3+Math.max(0,Math.sin(t*5+q))*3+shake*9+dizzy*7
 e(1,2,17,3+drop*.5,INK)
 P([-18,2+drop,-15,13+drop*.6,17,13+drop*.6,20,2+drop],rock);p([-18,2+drop,20,2+drop,19,6+drop,-17,6+drop],shade)
 for(let k=0;k<4;k++){b(-13+k*8,-1,6,6,BONE);b(-9+k*8,drop-2,6,6,BONE)}
}
function bloom(f:Foe,t:number,m:Mood){
 const wide=f.z>0?1:f.st===0?0:f.st===1?ease(f.t/24):1,spent=f.st===2||f.z>0?1:0,q=f.e,sway=Math.sin(t*1.8+q)
 const hx=7+sway*4+wide*4,hy=-36+spent*12-(f.st===1?wide*6:0),stem='#2f8f5a',petal=f.st===0?'#6a3186':'#9a45ba',inner='#ff4ad0'
 // Stones at its root, and a tendril curled on the ground.
 E(-12,36,11,6,'#7d8794');E(9,37,13,5.6,'#636c7a')
 if(!ink){c.strokeStyle=flash?'#fff':stem;c.lineWidth=3;c.beginPath();for(let k=0;k<=14;k++){const a=k*.5+1,r=9-k*.55;c.lineTo(-24+Math.cos(a)*r,30+Math.sin(a)*r*.8)}c.stroke()}
 // The stem, bending under the weight of the head, with thorns and two leaves.
 const mid=[-7-sway*3,6],neck=[hx-9,hy+14]
 L([0,34,mid[0],mid[1],neck[0],neck[1],hx-4,hy+4],7,stem);l([0,34,mid[0]+1.5,mid[1],neck[0]+1.5,neck[1]],2,'#52b878')
 for(const [x,y,d] of [[-3,24,-1],[-6,10,1],[-3,-6,-1],[neck[0],neck[1]+6,1]])p([x,y-3,x+d*8,y,x,y+3],'#1f6a40')
 part(mid[0],mid[1]+8,-.5+sway*.12,()=>P([0,0,-18,-9,-26,0,-16,5],'#3aa868'))
 part(mid[0]+3,mid[1]+18,.4-sway*.12,()=>P([0,0,16,-10,24,-1,14,5],'#2f8f5a'))
 // The head: a bud with spines down its back, that splits into two jaws of petal lined with teeth.
 part(hx,hy,-.2+spent*.5+sway*.05,()=>{
  for(const [x,y] of [[-15,-9],[-18,1],[-14,11]])P([x+3,y-3,x-7,y,x+3,y+3],'#4a1f62')
  const gape=wide*.62
  for(const side of [-1,1])part(-8,0,side*gape,()=>{
   P([-8,side*1,0,side*14,18,side*13,30,side*3,22,0,0,0],petal);p([-2,side*9,14,side*10,26,side*3,14,side*5],side<0?'#b866d6':'#5a2874')
   if(wide>.25)for(let k=0;k<4;k++)p([6+k*6,side*1,9+k*6,side*-5*wide,12+k*6,side*1],'#fff6e0')
  })
  if(wide>.1){e(6,0,10*wide,7*wide,inner);shine(8,0,26*wide,inner+'99')}
  E(-11,0,8,10,petal);e(-13,-3,4,5,'#b866d6')
 })
}
function imp(f:Foe,t:number,m:Mood){
 const cyc=f.t%105,lift=cyc>=42&&cyc<70&&!f.z?ease((cyc-42)/10):0,thrown=cyc>=70&&cyc<82&&!f.z?(cyc-70)/12:0,spent=m.open?1:0,q=f.e
 const air=Math.max(-1,Math.min(1,-f.vy/9)),squat=f.vy===0?Math.max(0,Math.sin(f.t/46*2*pi-1.2))*.12:0,coal='#1a1210',lava=m.warn?'#ffb347':'#ff7a2a'
 c.translate(0,0);c.scale(1-air*.1+squat*.6,1+air*.14-squat)
 // Thin legs, bent for the next hop.
 for(const side of [-1,1])L([side*5,-22,side*(10+squat*30),-11+air*4,side*8,0,side*14,0],4,coal)
 // A tail with a coal at its tip.
 L([-6,-20,-16,-16,-22,-24+Math.sin(t*5+q)*4],3,coal);E(-22,-26+Math.sin(t*5+q)*4,3.4,3.4,lava)
 P([-9,-38,9,-38,8,-18,-8,-18],coal);l([-4,-34,-1,-28,-5,-23],2,lava);l([4,-33,2,-26],2,lava)
 // The far arm on its hip.
 L([-8,-35,-15,-28,-9,-22],3.6,coal)
 // A big head: flame for hair, two pointed ears, eyes like slots in a stove.
 for(let k=0;k<5;k++){const x=-12+k*6,h=13+Math.sin(t*17+k*2.1+q)*5+(k===2?8:k%2?4:0)+lift*4;P([x-5,-60,x+Math.sin(t*11+k)*3,-62-h,x+5,-60],k%2?'#ff9a2a':'#ff6a1a')}
 for(let k=0;k<3;k++){const x=-7+k*7,h=8+Math.sin(t*19+k*1.7+q)*3;p([x-3,-60,x+Math.sin(t*13+k)*2,-62-h,x+3,-60],'#ffe27a')}
 P([-17,-49,-27,-58,-15,-58],coal);P([17,-49,27,-58,15,-58],coal)
 E(0,-48,16.5,15,coal);e(-4,-53,9,5,'#2e2420')
 if(!ink){
  const squint=spent?.4:1
  c.fillStyle=flash?'#fff':lava;for(const x of [-6.5,7]){c.beginPath();c.ellipse(x,-49,3.6,5*squint,x<0?.2:-.2,0,2*pi);c.fill()}
  shine(0,-49,17,lava+'55')
  c.strokeStyle=flash?'#fff':lava;c.lineWidth=2.2;c.lineJoin='round';c.beginPath();c.moveTo(-8,-41);for(let k=0;k<5;k++)c.lineTo(-6+k*3.5,k%2?-39:(spent?-40:-43));c.stroke()
 }
 // The near arm: up over its head with a coal, forward in the throw, then hanging empty.
 const a=lift?-1.9:thrown?-1.9+thrown*2.6:spent?1.3:.9+Math.sin(t*3+q)*.2,hx=8+Math.cos(a)*17,hy=-35+Math.sin(a)*17
 L([8,-35,8+Math.cos(a-.4)*9,-35+Math.sin(a-.4)*9,hx,hy],3.6,coal)
 if(lift){
  // The coal swells and its fuse spits as the throw comes.
  const r=6+lift*4+m.warn*2
  E(hx+2,hy-r,r,r,'#231a18');e(hx-1,hy-r-2,r*.45,r*.35,'#4a3a34');l([hx+2,hy-r*2,hx+6,hy-r*2-6],2,'#c9a06a')
  shine(hx+7,hy-r*2-7,8+Math.sin(t*40)*3,'#ffe27acc')
 }
}
// Morrath, the Hollow King. He faces the party, far bigger than anything else on the mountain.
function king(f:Foe,t:number,m:Mood){
 const hard=f.st===3,shield=f.st===1,stun=f.st===2,q=f.e
 const slam=!shield&&!stun?(()=>{const u=f.t%(hard?200:310);return u>=116&&u<150?(u-116)/34:u>=150&&u<166?1-(u-150)/16*1.6:0})():0
 const roar=!shield&&!stun?(()=>{const u=f.t%(hard?78:112);return u>=34&&u<60?(u-34)/26:u>=60&&u<72?1:0})():0
 const fur='#3a2a60',fur2='#2a1c4a',fur3='#57418a',breath=Math.sin(t*1.6+q)
 c.translate(0,stun?26:0);c.rotate(stun?.1:Math.sin(t*.9+q)*.02)
 // The torn hem, dripping.
 const hem=[-96,60];for(let k=0;k<=14;k++){const u=k/14,x=96-u*192;hem.push(x+Math.sin(t*2.4+k*1.1)*5,k%2?170+Math.sin(t*1.7+k)*8:128+Math.sin(k*2.3)*10)}
 P(hem,fur2)
 if(!ink)for(let k=0;k<7;k++){const u=(t*.45+k*.37)%1,x=-78+k*26;c.fillStyle='#7a1a2a';c.globalAlpha=1-u;c.fillRect(x,150+u*46,5,9);c.globalAlpha=1}
 // Arms: hung at his sides, thrown up for the blow that shakes the ground, crossed while the shield holds, limp when the bell has rung.
 const claw=(side:number)=>{
  const raise=Math.max(0,slam),down=slam<0?-slam:0
  const sh=[side*112,-52],el=shield?[side*96,26]:stun?[side*132,44]:[side*(150+raise*14),18-raise*96+down*30],ha=shield?[side*18,10]:stun?[side*128,128]:[side*(138+raise*34+Math.sin(t*1.3+side)*5),96-raise*236+down*60]
  L([sh[0],sh[1],el[0],el[1],ha[0],ha[1]],40,fur);l([sh[0],sh[1]-6,el[0]+side*6,el[1]-4],12,fur3)
  // Tufts along the arm.
  for(let k=0;k<4;k++){const u=k/4,x=sh[0]+(el[0]-sh[0])*u+side*18,y=sh[1]+(el[1]-sh[1])*u;P([x-side*4,y-10,x+side*14,y,x-side*4,y+10],fur)}
  E(ha[0],ha[1],26,23,fur2)
  const out=shield?-side:side,splay=raise*.3+(stun?-.4:0)
  for(let k=-1;k<=2;k++){const a=(shield?pi/2:pi/2-raise*pi)+k*(.34+splay)*out+out*.2,bx=ha[0]+Math.cos(a)*20,by=ha[1]+Math.sin(a)*20;P([bx-Math.sin(a)*6,by+Math.cos(a)*6,bx+Math.cos(a)*34,by+Math.sin(a)*34,bx+Math.sin(a)*6,by-Math.cos(a)*6],'#c94a5a');p([bx,by,bx+Math.cos(a)*30,by+Math.sin(a)*30,bx+Math.sin(a)*4,by-Math.cos(a)*4],'#f08a8a')}
 }
 claw(-1);claw(1)
 // The body: a barrel of dark fur with a ruff across the shoulders.
 const ruff=[-124,-30];for(let k=0;k<=12;k++){const u=k/12,x=-124+u*248;ruff.push(x,-74-Math.sin(u*pi)*34-(k%2?16:0)+breath*2)}
 ruff.push(124,-30,112,60,-112,60);P(ruff,fur)
 E(0,40,104+breath*2,100,fur);e(0,58,84,72,fur2);e(-30,-40,60,30,fur3)
 // Ribs, a row of crude stitches, and the heart that keeps him: it beats faster as he weakens.
 const beat=.5+.5*Math.sin(t*(hard?9:5)+q),weak=1-f.hp/Math.max(1,f.max)
 if(!ink){
  c.strokeStyle=flash?'#fff':BONE;c.lineWidth=7;c.lineCap='round'
  for(const side of [-1,1])for(let k=0;k<3;k++){c.beginPath();c.moveTo(side*18,-6+k*20);c.quadraticCurveTo(side*58,-14+k*20,side*84,6+k*22);c.stroke()}
  c.lineWidth=4;c.beginPath();c.moveTo(-50,104);c.lineTo(40,132);c.stroke();for(let k=0;k<5;k++){const x=-42+k*19,y=106+k*6;c.beginPath();c.moveTo(x-5,y+9);c.lineTo(x+5,y-9);c.stroke()}
 }
 shine(0,6,70+beat*30+weak*30,'#ff4a9a'+(stun?'33':'88'));P([0,30,-20,6,-12,-10,0,-2,12,-10,20,6],stun?'#8a3a5a':'#ff5aa0');e(-6,2,6,5,'#ffc0dc')
 // A gold scarf with a tail that hangs to his waist, and a lantern on a chain.
 P([-70,-64,70,-64,64,-36,0,-18,-64,-36],GOLD);p([-64,-44,0,-26,64,-44,64,-36,0,-18,-64,-36],GOLD2)
 part(52,-40,Math.sin(t*1.4+q)*.06,()=>{P([-14,0,14,0,16,84,6,74,0,88,-8,74,-16,84],GOLD);p([-14,0,-2,0,-6,78,-16,84],GOLD2);e(-5,40,4,6,DARK);e(6,40,4,6,DARK)})
 part(-44,-34,Math.sin(t*1.9+q)*.16+(slam>0?slam*.3:0),()=>{if(!ink){c.strokeStyle='#8a90a8';c.lineWidth=4;for(let k=0;k<6;k++){c.beginPath();c.ellipse(0,8+k*13,4,6.4,0,0,2*pi);c.stroke()}}B(-15,86,30,40,GOLD2);b(-11,90,22,32,'#2a2048');b(-6,96,12,20,'#ffe9a0');P([-18,86,0,74,18,86],GOLD);shine(0,106,46,'#ffd98a77')})
 // The head: a cracked skull under a hood, with a crown of horn. The jaw drops when he spits shadow.
 part(0,-96+breath*3,stun?.42:Math.sin(t*1.1+q)*.04+(slam>0?-slam*.12:0),()=>{
  P([-62,30,-70,-30,-40,-74,0,-88,40,-74,70,-30,62,30],fur2)
  for(const [x,y,lean,h] of [[-52,-52,-.5,62],[-26,-74,-.22,74],[26,-74,.22,74],[52,-52,.5,62],[0,-82,0,50]] as number[][])part(x,y,lean,()=>{P([-11,6,-5,-h*.55,0,-h,6,-h*.5,11,6],'#d0647a');p([-3,2,0,-h*.9,5,-h*.45,6,2],'#f09aa6');l([-8,-h*.3,6,-h*.36],2,'#a03a52')})
  const gape=8+roar*30+(stun?16:0)
  P([-38,20,-34,44+gape,-14,56+gape,14,56+gape,34,44+gape,38,20],'#d8c896');e(0,34+gape*.5,26,10+gape*.5,'#2a0a1e')
  for(let k=0;k<6;k++){b(-25+k*9,22,7,11,'#fff6dc');b(-25+k*9,40+gape,7,-10,'#fff6dc')}
  P([-46,-40,-22,-54,22,-54,46,-40,50,-4,40,26,-40,26,-50,-4],BONE);p([8,-54,22,-54,46,-40,50,-4,40,26,26,26,34,-8],'#cdbd8c')
  l([-8,-54,-14,-36,-4,-24,-10,-10],2.6,'#8a7a52')
  // One socket holds a pale light and the other a red one.
  e(-22,-12,15,16,'#1a0a16');e(24,-12,15,16,'#3a0a16')
  if(!stun){e(-22,-12,6+roar*2,7+roar*2,'#fff6e0');shine(-22,-12,24,'#fff6e088');e(24,-12,6.5+roar*3,7.5+roar*3,'#ff3a6a');shine(24,-12,30+roar*20,'#ff3a6a99')}
  else{l([-30,-12,-14,-12],4,'#8a7a52');l([16,-12,32,-12],4,'#8a7a52')}
  p([-5,8,0,-2,5,8],'#1a0a16')
  if(roar>.2)shine(0,40+gape*.5,50*roar,'#b070ffaa')
 })
}
// A cave bat, small enough to miss until it is on you.
export function bat(c0:Ctx,x:number,y:number,t:number,dir:number){
 c=c0;flash=false
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1)
 const flap=Math.sin(t*24),paint=()=>{
  for(const side of [-1,1])part(side*9,-2,side*(-.2+flap*.7),()=>{
   P([0,-3,side*14,-13,side*30,-8,side*27,2,side*20,-2,side*15,5,side*8,0,0,6],'#2e3c7a');l([0,-2,side*14,-12,side*28,-7],1.6,'#56649e');l([side*14,-12,side*15,4],1.4,'#56649e')
  })
  P([-10,-8,-13,-25,-3,-13],'#24306a');P([10,-8,13,-25,3,-13],'#24306a');p([-9,-11,-11,-21,-5,-13],'#c96a8a');p([9,-11,11,-21,5,-13],'#c96a8a')
  E(0,0,12,11.5,'#24306a');e(-2,-3,8,6,'#33428c')
  e(-4.6,-2,3.6,4,'#ffd84a');e(4.6,-2,3.6,4,'#ffd84a');b(-5.4,-3.4,2,3.6,INK);b(3.8,-3.4,2,3.6,INK)
  p([-3,5,-1.5,9,0,5],'#fff6e0');p([0,5,1.5,9,3,5],'#fff6e0')
 }
 ink=true;paint();ink=false;paint()
 c.restore()
}
// The worms that come up where the ground has gone bad. Seven rings, the head last. It gathers into an arch and reaches,
// rears up before it snaps, and lies stretched out afterwards.
function worm(f:Foe,t:number){
 const n=7,dazed=f.z>0
 const pull=f.st===0&&!dazed?Math.max(0,-Math.sin(f.t/7+f.e)):0,rear=f.st===1?Math.min(1,f.t/9):0,snap=f.st===2,limp=f.st===3||dazed
 c.translate(0,10);c.scale(1.25,1.25)
 const gap=snap?8.4:limp?7.2:6.8-2.5*pull,pts:number[][]=[]
 for(let k=0;k<n;k++){
  const u=k/(n-1)
  let x=(k-(n-1)/2)*gap+(snap?7:0),y=-5-Math.sin(u*pi)*11*pull+(limp?0:Math.sin(t*5+k*.9)*.8)
  // Rearing: the front rings lift and curl back over the rest.
  if(rear&&u>.45){const q=(u-.45)/.55;y-=q*q*27*rear;x-=q*q*9*rear}
  if(snap&&u>.6)y-=2
  pts.push([x,y,k===n-1?7.6:4+u*2.8])
 }
 pts.forEach(([x,y,r],k)=>{E(x,y,r,r,k===n-1?'#8f3777':k%2?'#7a2d66':'#652352');b(Math.round(x-r*.45),Math.round(y-r*.78),Math.round(r*.9),2,k===n-1?'#b95a9c':'#9a4484');b(Math.round(x-r*.4),Math.round(y+r*.5),Math.round(r*.8),2,'#d9a0c4')})
 const [hx,hy]=pts[n-1],gape=rear*.75+(snap?1:0)
 // Jaws: two pale hooks that open wide for the snap.
 for(const side of [-1,1])part(hx+5,hy+side*2.5,side*(.25+gape*.7),()=>{P([-1,-2.2,10,side*1.4,-1,2.2],'#f6ead2')})
 if(gape>.3)e(hx+5,hy,2.6*gape,2.6*gape,'#2a0a1e')
 if(limp)b(hx-3,hy-3,5,2,INK)
 else{shine(hx,hy-2,13,rear||snap?'#ff5a8acc':'#c890ffaa');b(hx-3,hy-5,6,6,INK);b(hx-2,hy-4,4,4,rear||snap?'#ffd0dc':'#f0dcff');b(hx,hy-3,2,2,rear||snap?'#ff3a6a':'#7a3ad0')}
}
const painters:Record<number,(f:Foe,t:number,m:Mood)=>void>={[REN]:ren,[WISP]:wisp,[BRUTE]:brute,[CAPTAIN]:brute,[HOWL]:howler,[WARDEN]:warden,[BEG]:beggle,[GNASH]:gnasher,[BLOOM]:bloom,[IMP]:imp,[KING]:king,[WORM]:worm}
// How much bigger than its drawing each kind stands.
const scale:Record<number,number>={[CAPTAIN]:1.2}
// Draws one creature where it stands. alpha fades the whole of it, for arrivals and endings.
export function beast(c0:Ctx,f:Foe,t:number,alpha=1){
 const paint=painters[f.k]
 if(!paint)return false
 c=c0
 const m:Mood={warn:threat(f)?.p||0,open:open(f)},rise=f.born>0?Math.min(1,f.born/40):0,size=scale[f.k]||1
 const rush=((f.k===REN||f.k===WISP)&&f.st===2)||((f.k===BRUTE||f.k===CAPTAIN)&&f.st===2)||(f.k===WARDEN&&f.st===1)||(f.k===BEG&&f.st===1)
 c.save()
 c.translate(Math.round(f.x)+(m.warn&&f.k!==GNASH&&f.k!==BEG?Math.sin(t*70)*2:0),Math.round(f.y))
 if(f.k===WORM&&rise){c.beginPath();c.rect(-80,-110,160,120);c.clip()}
 // It rises out of the ground, or out of the dark, as it arrives.
 c.translate(0,rise*(f.k===KING?60:f.k===WORM?30:26));c.globalAlpha*=alpha*(f.k===WORM?1:1-rise*.9)
 if(f.k!==KING)c.scale(f.ax<0?-size:size,size)
 // A blow squashes it and knocks it about for a moment.
 if(f.hit>0){const h=f.hit/8;c.translate(Math.sin(f.hit*2.4)*4,0);c.scale(1+.13*h,1-.13*h)}
 const breath=Math.sin(t*2.2+f.e)*.018;c.scale(1+breath,1-breath)
 // A rush leaves two fading copies behind it.
 if(rush){const a=c.globalAlpha;ink=false;flash=false;for(const k of [2,1]){c.globalAlpha=a*.22;c.save();c.translate(-k*17,0);paint(f,t,m);c.restore()}c.globalAlpha=a}
 flash=f.hit>5
 // Each pass sets its own pose, so each starts from the same place.
 for(const pass of [true,false]){ink=pass;c.save();paint(f,t,m);c.restore()}
 flash=false
 c.restore()
 return true
}
// A creature that has just been beaten: it flashes white, thins, lifts off the ground and is gone. u runs from 0 to 1.
export function fading(c0:Ctx,k:number,x:number,y:number,dir:number,t:number,u:number){
 const f:Foe={i:0,k,x:0,y:0,vx:0,vy:0,hp:0,max:1,t:0,st:k===GNASH?0:3,hit:u<.3?8:0,slow:0,born:0,c:0,e:k,ax:dir,ay:0,a:0,b:0,gy:0,r:0,z:0}
 c0.save();c0.translate(x,y-u*u*46);c0.scale(1-u*.35,1+u*.3);beast(c0,f,t,1-u);c0.restore()
}
// One creature standing for its picture, with its feet on a point and drawn to a given height: for the opening cards and the map of who is who.
const height:Record<number,number>={[REN]:100,[KING]:360,[BRUTE]:164,[WISP]:54}
export function figure(c0:Ctx,k:number,x:number,y:number,tall:number,t:number,flip=1,st=0,hit=0){
 const s=tall/(height[k]||100),f:Foe={i:0,k,x:0,y:0,vx:0,vy:0,hp:1,max:1,t:st?12:Math.floor(t*60),st,hit,slow:0,born:0,c:0,e:k,ax:flip,ay:0,a:0,b:0,gy:0,r:0,z:0}
 c0.save();c0.translate(x,y-tall/2);c0.scale(s,s);beast(c0,f,t);c0.restore()
}

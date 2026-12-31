// A champion with the weapon in their hand. The body is the game's own sprite, drawn without the tool it carries;
// the arm, the grip and the weapon are drawn here so they can move: carried at rest, pumping on the run, and through every blow.
import {hero,tones,type Pose} from '../heroes.ts'
import {heroWho,kits} from './story.ts'
type Ctx=CanvasRenderingContext2D
const pi=Math.PI,INK='#0a0f24',SKIN='#fff3d2'
// age counts steps since the blow began, or -1 at rest. total is how long until the next can start. combo is 1 or 2 for the first
// two blows of a run and heavy marks the third. light holds a candle in the other hand, for the dark.
// push is 1 while the champion leans on a stone and 2 while they hold one to pull it: both hands are on the stone and the weapon is put away.
export type Hold={age:number,total:number,combo:number,heavy:boolean,light?:boolean,push?:number}
type Grip={x:number,y:number,a:number}
const ease=(u:number)=>1-Math.pow(1-Math.max(0,Math.min(1,u)),3),soft=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
const mix=(p:Grip,q:Grip,u:number):Grip=>({x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u,a:p.a+(q.a-p.a)*u})
const G=(x:number,y:number,a:number):Grip=>({x,y,a})
// For each weapon: where it is carried, and where each blow starts and ends. The last blow of each list is the heavy third.
const rest=[G(13,-19,.2),G(10,-22,-2.02),G(18,-25,-1.571),G(14,-23,-1.05),G(13,-19,-1.0)]
const blows:[Grip,Grip][][]=[
 [[G(1,-37,-2.1),G(23,-17,.6)],[G(-4,-13,1.3),G(22,-33,-.75)],[G(0,-38,-2.3),G(24,-15,.75)]],
 [[G(3,-31,-2.6),G(14,-21,.24)],[G(3,-31,-2.6),G(14,-21,.24)],[G(0,-33,-3.2),G(16,-21,.26)]],
 [[G(6,-28,-.5),G(27,-30,-.1)],[G(11,-29,-2.5),G(17,-24,.3)],[G(8,-31,-2.9),G(18,-22,.48)]],
 [[G(9,-31,-2.3),G(19,-22,.3)],[G(11,-17,1.1),G(19,-30,-.95)],[G(7,-33,-2.7),G(20,-20,.55)]],
 [[G(5,-33,-2.4),G(19,-18,.72)],[G(9,-15,1.0),G(19,-31,-1.25)],[G(3,-35,-2.9),G(20,-16,.9)]]]
// How far from the hand each weapon's edge reaches, for the streak it leaves, and the colour of that streak.
const span=[[8,27],[22,48],[26,46],[10,28],[12,45]],streak=['#ffd9a0','#ffe2a0','#fff1b8','#9ff6ff','#e6eeff']
export function armed(c:Ctx,h:number,t:number,pose:Pose,hold:Hold|null){
 const [seat,skin]=heroWho[h]
 if(!hold){hero(c,seat,skin,seat,t,pose);return}
 hero(c,seat,skin,seat,t,{...pose,bare:true})
 const kind=kits[h].kind,[A,B,L]=tones(seat,skin),air=pose.ground===false,run=!!pose.dx&&!air
 const line=(p:number[],w:number,col:string)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='butt';c.lineJoin='round';c.beginPath();c.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.stroke()}
 const both=(p:number[],w:number,col:string)=>{line(p,w+4,INK);line(p,w,col)}
 const glow=(x:number,y:number,r:number,col:string)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 // The sleeve from the shoulder to the wrist, a cuff, and the fist that closes over the handle.
 const arm=(sx:number,sy:number,g:Grip,sleeve:string,cuff:string)=>{
  const dx=g.x-sx,dy=g.y-sy,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len
  both([sx,sy,g.x-ux*3,g.y-uy*3],6,sleeve);line([g.x-ux*7,g.y-uy*7,g.x-ux*3,g.y-uy*3],6,cuff)
 }
 const fist=(g:Grip,col:string)=>{c.fillStyle=INK;c.fillRect(Math.round(g.x)-5,Math.round(g.y)-5,10,10);c.fillStyle=col;c.fillRect(Math.round(g.x)-3,Math.round(g.y)-3,6,6);c.fillStyle='#0000002e';c.fillRect(Math.round(g.x)-3,Math.round(g.y)+1,6,2)}
 // The streak a fast edge leaves behind it: a band from where the blow began to where it is now, brightest at the edge.
 const smear=(g:Grip,from:number,to:number,r0:number,r1:number,col:string,alpha:number)=>{
  if(alpha<=0||Math.abs(to-from)<.05)return
  const n=8,back=to<from
  for(let q=0;q<n;q++){
   const a0=from+(to-from)*q/n,a1=from+(to-from)*(q+1)/n
   c.globalAlpha=alpha*Math.pow((q+1)/n,2.2);c.fillStyle=col;c.beginPath();c.arc(g.x,g.y,r1,a0,a1,back);c.arc(g.x,g.y,r0+(r1-r0)*(1-(q+1)/n)*.7,a1,a0,!back);c.closePath();c.fill()
  }
  c.globalAlpha=1
 }
 // Where the hand is now: resting, somewhere in the blow, or on its way back.
 const {age,total}=hold,third=hold.heavy,which=third?2:hold.combo===2?1:0
 const idle=G(rest[kind].x+(run?Math.sin(t*21)*3.5:0),rest[kind].y+(run?Math.abs(Math.cos(t*21))*-2:Math.sin(t*2.3)*1)-(air?4:0),rest[kind].a+(run?Math.sin(t*21)*.1:Math.sin(t*2.3)*.03)-(air?Math.max(-.3,Math.min(.3,(pose.v||0)*.03)):0))
 const [from,to]=blows[kind][which]
 const hitting=age>=0&&age<10,k=ease(age/5.5)
 const g=age<0?idle:hitting?mix(from,to,k):mix(to,idle,soft((age-10)/Math.max(5,total-10)))
 const fade=hitting?1-age/9:0
 c.save()
 // The arm leans and steps with the body.
 c.translate(pose.push||0,0);c.rotate((pose.lean||0)*.9)
 const cuff=kind===1?'#c98a2e':kind===3?L:'#ffe298',hand=kind===1?B:SKIN
 if(hold.light){
  // A candle in the other hand, held out in front and a little high.
  const cx=-13+(run?Math.sin(t*21+3)*2:0),cy=-27+Math.sin(t*2.3+1)
  arm(-5,-26,G(cx,cy,0),A,cuff)
  c.fillStyle=INK;c.fillRect(cx-4,cy-11,8,15);c.fillStyle='#f4ead2';c.fillRect(cx-2,cy-9,4,11);c.fillStyle='#c9b98f';c.fillRect(cx+1,cy-9,1,11)
  c.fillStyle='#c98a2e';c.fillRect(cx-5,cy+1,10,3)
  const fl=Math.sin(t*23)*1.2
  glow(cx,cy-14,16,'#ffd98acc');c.fillStyle='#ff9a3a';c.beginPath();c.moveTo(cx-3,cy-10);c.quadraticCurveTo(cx-4+fl,cy-17,cx+fl,cy-21);c.quadraticCurveTo(cx+4+fl,cy-17,cx+3,cy-10);c.fill()
  c.fillStyle='#fff6c8';c.fillRect(cx-1,cy-15,2,5)
  fist(G(cx,cy+1,0),hand)
 }
 if(hold.push){
  // Both hands flat on the stone, or hooked through its ring.
  const reach=hold.push===2?19:17,shake=hold.push===1&&run?Math.sin(t*21)*1:0
  for(const [sy,hy] of [[-27,-34],[-25,-21]]){const q=G(reach+shake,hy,0);arm(4,sy,q,A,cuff);fist(q,hand)}
  c.restore();return
 }
 if(kind===0){
  // Ember knives: one in each hand. The blows come from each hand in turn, and the third from both at once.
  const knife=(q:Grip)=>{c.save();c.translate(q.x,q.y);c.rotate(q.a);both([-3,0,7,0],3,'#8a5a2a');c.fillStyle=INK;c.beginPath();c.moveTo(5,-5.5);c.lineTo(28,0);c.lineTo(5,5.5);c.fill();c.fillStyle='#ffe2a0';c.beginPath();c.moveTo(8,-2.8);c.lineTo(24,0);c.lineTo(8,2.8);c.fill();c.fillStyle='#fff8dc';c.fillRect(9,-1,10,1);c.restore()}
  const off=G(-9+(run?-Math.sin(t*21)*3.5:0),-18+(run?0:Math.sin(t*2.3+1)),2.8)
  const [f2,t2]=blows[0][1]
  const front=age<0||which===1?idle:g
  const rear=age<0?off:which===0?off:hitting?mix(third?G(-6,-14,1.4):f2,third?G(21,-34,-.7):t2,k):mix(third?G(21,-34,-.7):t2,off,soft((age-10)/Math.max(5,total-10)))
  if(hitting&&which!==0)smear(rear,(third?1.4:f2.a),rear.a,span[0][0],span[0][1],streak[0],fade)
  arm(-6,-25,rear,A,cuff);knife(rear);fist(rear,hand)
  if(hitting&&which!==1)smear(front,from.a,front.a,span[0][0],span[0][1],third?'#fff1cb':streak[0],fade)
  arm(5,-26,front,A,cuff);knife(front);fist(front,hand)
 }else if(kind===1){
  // Forge hammer: both hands on the haft. Carried on the shoulder, brought over the head and down onto the ground.
  const up=G(g.x+Math.cos(g.a)*10,g.y+Math.sin(g.a)*10,g.a)
  if(hitting)smear(g,from.a,g.a,span[1][0],span[1][1],third?'#fff1cb':streak[1],fade)
  arm(-4,-27,up,A,cuff);arm(6,-27,g,A,cuff)
  c.save();c.translate(g.x,g.y);c.rotate(g.a)
  both([-7,0,32,0],4,'#8a5a2a')
  c.fillStyle=INK;c.fillRect(27,-16,24,32);c.fillStyle='#7f8aa0';c.fillRect(29,-14,20,28);c.fillStyle='#dfe6f2';c.fillRect(29,-14,20,5);c.fillStyle='#4f5870';c.fillRect(29,9,20,5)
  c.fillStyle='#c98a2e';c.fillRect(29,-14,3,28);c.fillRect(46,-14,3,28);c.fillStyle=L;c.fillRect(35,-5,8,10)
  c.restore()
  fist(up,hand);fist(g,hand)
  if(age>=4&&age<13){
   // The head meets the ground: a burst of light and chips of stone.
   const hx=g.x+Math.cos(g.a)*40,u=(age-4)/9
   c.globalAlpha=1-u;glow(hx,0,30+u*26,'#ffd98acc')
   c.strokeStyle='#fff1cb';c.lineWidth=3;for(let q=0;q<(third?7:5);q++){const a=-pi*(q+.5)/(third?7:5),r0=10+u*(third?34:22),r1=r0+9;c.beginPath();c.moveTo(hx+Math.cos(a)*r0,Math.sin(a)*r0);c.lineTo(hx+Math.cos(a)*r1,Math.sin(a)*r1);c.stroke()}
   c.globalAlpha=1
  }
 }else if(kind===2){
  // Sun staff: held upright as he walks. A thrust, a sweep, and for the third an overhead blow that ends in a flare.
  const low=G(g.x-Math.cos(g.a)*10,g.y-Math.sin(g.a)*10,g.a),thrust=hitting&&which===0
  if(hitting&&which!==0)smear(g,from.a,g.a,span[2][0],span[2][1]+(third?8:0),streak[2],fade)
  arm(5,-27,g,L,cuff)
  c.save();c.translate(g.x,g.y);c.rotate(g.a)
  both([-23,0,32,0],3,'#7a4a22');line([-23,-1,32,-1],1,'#b0733a')
  const turn=t*.8
  c.fillStyle=INK;c.beginPath();c.moveTo(29,0);c.lineTo(38,-9);c.lineTo(47,0);c.lineTo(38,9);c.fill()
  c.fillStyle='#ffcf4a';c.beginPath();c.moveTo(31,0);c.lineTo(38,-7);c.lineTo(45,0);c.lineTo(38,7);c.fill()
  c.fillStyle='#fff9d8';c.beginPath();c.moveTo(34,0);c.lineTo(38,-4);c.lineTo(42,0);c.lineTo(38,4);c.fill()
  c.fillStyle='#ffe298';for(let q=0;q<4;q++){const a=turn+q*pi/2;c.fillRect(38+Math.cos(a)*12-1.5,Math.sin(a)*12-1.5,3,3)}
  glow(38,0,17+(hitting?k*10:0),'#ffe27c80')
  if(hitting){
   // The flare leaps from the head of the staff, further than any blade.
   const far=thrust?30+k*34:18+k*(third?30:16),big=(third?1.5:1)*(1-age/11)
   glow(38+far*.5,0,(30+k*26)*big,'#ffe27acc')
   c.fillStyle='#fff6c8';c.globalAlpha=Math.max(0,1-age/9)
   c.beginPath();c.moveTo(44,-5*big);c.lineTo(44+far,0);c.lineTo(44,5*big);c.fill()
   for(let q=0;q<6;q++){const a=q*pi/3+t*5;c.fillRect(38+far*.7+Math.cos(a)*(10+k*14)*big-2,Math.sin(a)*(10+k*14)*big-2,4,4)}
   c.globalAlpha=1
  }
  c.restore()
  fist(low,hand);fist(g,hand)
 }else if(kind===3){
  // Tide wand: a flick of the wrist, and a ribbon of water follows the tip.
  if(hitting)smear(g,from.a,g.a,span[3][0],span[3][1]+(third?10:0),streak[3],fade*.9)
  arm(6,-26,g,A,cuff)
  c.save();c.translate(g.x,g.y);c.rotate(g.a)
  both([-4,0,19,0],3,'#96eef2');line([0,-1,17,-1],1,'#e6ffff')
  const orb=5.5+Math.sin(t*4)*.6+(hitting?k*2.5:0)
  c.fillStyle=INK;c.beginPath();c.arc(23,0,orb+2,0,2*pi);c.fill();c.fillStyle='#55ddf2';c.beginPath();c.arc(23,0,orb,0,2*pi);c.fill();c.fillStyle='#e6ffff';c.fillRect(21,-3,3,3)
  glow(23,0,hitting?24:13,'#55eeff88')
  c.restore()
  if(hitting){
   // Drops thrown off the end of the flick.
   c.fillStyle='#c9fbff'
   for(let q=0;q<(third?7:4);q++){const a=g.a-(to.a-from.a)*.1*q,r=30+q*5+k*8;c.globalAlpha=fade;c.fillRect(Math.round(g.x+Math.cos(a)*r)-2,Math.round(g.y+Math.sin(a)*r)-2,q%2?3:4,q%2?3:4)}
   c.globalAlpha=1
  }
  fist(g,hand)
 }else{
  // Reef cutlass: carried point up. A cut down, a cut back up, and a wide third from over the shoulder.
  if(hitting)smear(g,from.a,g.a,span[4][0],span[4][1]+(third?8:0),third?'#ffffff':streak[4],fade)
  arm(6,-26,g,A,cuff)
  c.save();c.translate(g.x,g.y);c.rotate(g.a);if(which===1&&age>=0)c.scale(1,-1)
  both([-5,0,9,0],4,'#c98a2e')
  c.strokeStyle=INK;c.lineWidth=7;c.beginPath();c.arc(8,0,7,-1.2,1.2);c.stroke();c.strokeStyle='#ffe298';c.lineWidth=3;c.beginPath();c.arc(8,0,7,-1.2,1.2);c.stroke()
  c.fillStyle=INK;c.beginPath();c.moveTo(10,-6);c.quadraticCurveTo(32,-11,47,-2);c.quadraticCurveTo(32,8,10,6);c.fill()
  c.fillStyle='#dfe9ff';c.beginPath();c.moveTo(13,-3.4);c.quadraticCurveTo(31,-7.5,42,-2);c.quadraticCurveTo(31,4.5,13,3.4);c.fill()
  c.fillStyle='#ffffff';c.beginPath();c.moveTo(14,-3);c.quadraticCurveTo(30,-6.6,40,-2.4);c.quadraticCurveTo(30,-4.4,14,-1.4);c.fill()
  c.restore()
  fist(g,hand)
 }
 c.restore()
}

// The champions as every mode but the Arena shows them: on menus, in the Chronicle, in Adventure, Race and Story.
// The figures themselves are the Arena's, see arena/figure.ts. This file picks the pose, adds the light around them,
// and puts them in the colour of the element they carry, so a courier stays recognisable after trading powers at a shrine.
import {colors} from './sim.ts'
import {champOf,codeOf} from './cast.ts'
import {body,stand,type Body,type Mood,type State} from './arena/rig.ts'
import {drawStill} from './arena/figure.ts'
import {suitOf} from './arena/suits.ts'
type Ctx=CanvasRenderingContext2D
// lean tilts the body, sx and sy squash or stretch it, spin turns it head over heels and push shifts it forward: the caller's own motion on top of the built-in run, jump and breathing.
// hand is where the near hand goes, and tool draws what it holds, under the fingers.
export type Pose={dx?:number,ground?:boolean,v?:number,dash?:number,ward?:number,glory?:number,lean?:number,sx?:number,sy?:number,spin?:number,push?:number,mood?:Mood,hand?:[number,number],tool?:()=>void}
const WHITE='#ffffff',INK='#0b1024'
const pi=Math.PI
let c:Ctx,T=0,L='',M=''
function trace(p:number[]){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
 c.closePath()
}
function glow(x:number,y:number,rad:number,col:string){
 const g=c.createRadialGradient(x,y,0,x,y,rad)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-rad,y-rad,2*rad,2*rad)
}

function ring(x:number,y:number,rad:number,col:string,w=2,amount=1){
 c.beginPath();c.arc(x,y,rad,-pi/2,2*pi*amount-pi/2);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}

function oval(x:number,y:number,rx:number,ry:number,col:string,w=1.5){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
const spark=(x:number,y:number,s:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)}
const cycle=(speed:number,k:number,n:number)=>((T*speed+k/n)%1+1)%1
function cinderAura(front:boolean){
 if(front)return
 for(let k=0;k<7;k++){
  const f=cycle(.55,k,7),x=-22+((k*37)%34)+Math.sin(T*3+k)*3
  spark(x,-8-f*56,f<.6?3:2,f<.5?'#fff0a8':M)
 }
}

function vulcanAura(front:boolean){
 if(front){
  glow(1,-22,10+Math.sin(T*5)*2,'#ffd96a90');glow(8,-39,13,'#ffb02a45')
  return
 }
 for(let k=0;k<8;k++){
  const f=cycle(.4,k,8),x=(k%2?-14:13)+Math.sin(T*2+k*2)*4
  spark(x,-32-f*42,f<.5?3:2,f<.4?'#ffe9a0':M)
 }
 glow(0,-2,26,M+'55')
}

function solAura(front:boolean){
 for(let k=0;k<3;k++){
  const a=T*1.7+k*2*pi/3,near=Math.sin(a)>0
  if(near!==front)continue
  const x=Math.cos(a)*29,y=-27+Math.sin(a)*7
  glow(x,y,11,'#ffe27c85');spark(x,y,5,'#fff9d8');spark(x,y,3,'#ffd23a')
 }
 if(front)glow(17,-58,17,'#ffe27c70')
}

function rippleAura(front:boolean){
 if(!front){
  for(let k=0;k<2;k++){const f=cycle(.5,k,2);oval(0,-1,10+f*20,2+f*4,M+(f<.5?'aa':'44'))}
  return
 }
 for(let k=0;k<5;k++){
  const f=cycle(.33,k,5),x=-24+((k*29)%44)+Math.sin(T*2+k*1.7)*3
  ring(x,-4-f*58,2+(k%3),f>.8?M+'55':'#d8fdff',1.2)
 }
 const a=T*1.3,x=Math.cos(a)*27,y=-40+Math.sin(a*2)*5
 glow(x,y,10,M+'70');c.fillStyle='#eaffff'
 trace([x,y-6,x+4,y,x,y+4,x-4,y]);c.fill();spark(x-1,y,2,M)
}

function glacierAura(front:boolean){
 if(!front){glow(0,-2,30,'#e6ffff66');glow(1,-58,22,'#bfe9ff44');return}
 for(let k=0;k<6;k++){
  const f=cycle(.16,k,6),x=-26+((k*23)%52)+Math.sin(T*1.4+k*2)*4,y=-66+f*62
  c.fillStyle=f>.85?'#ffffff55':'#ffffff'
  c.fillRect(Math.round(x)-2,Math.round(y),5,1);c.fillRect(Math.round(x),Math.round(y)-2,1,5)
  if(k%2)spark(x+.5,y+.5,3,'#dff6ff')
 }
 for(let k=0;k<3;k++){
  const a=T*.9+k*2*pi/3,x=Math.cos(a)*27,y=-30+Math.sin(a)*9
  if(Math.sin(a)>-.2){c.fillStyle='#d9f4ff';trace([x,y-5,x+3,y,x,y+5,x-3,y]);c.fill();spark(x,y-1,1,WHITE)}
 }
}
function marinaAura(front:boolean){
 for(let k=0;k<16;k++){
  const a=T*2.6+k*.42,near=Math.sin(a)>0
  if(near!==front)continue
  const x=Math.cos(a)*24,y=-9+Math.sin(a)*5-k*.9,s=k<4?2:k<12?4:3
  spark(x,y,s,k%4===0?'#eaffff':M+(k<4?'88':'dd'))
 }
}
function pyraAura(front:boolean){
 // Small feathers that fall slowly and go out.
 if(front)return
 for(let k=0;k<6;k++){
  const f=cycle(.22,k,6),x=-28+((k*31)%56)+Math.sin(T*1.8+k*2)*7,y=-62+f*58
  c.save();c.translate(x,y);c.rotate(Math.sin(T*1.8+k*2)*.8+.6);c.globalAlpha*=(1-f)*.95
  c.fillStyle=k%2?M:L;c.beginPath();c.ellipse(0,0,2.2,5.5,0,0,2*pi);c.fill();c.restore()
 }
}
function koiAura(front:boolean){
 // Two drops shaped like fish swim round him.
 if(!front){oval(0,-1,20+Math.sin(T*2)*3,4,M+'66')}
 for(let k=0;k<2;k++){
  const a=T*1.15+k*pi,near=Math.sin(a)>0
  if(near!==front)continue
  const x=Math.cos(a)*30,y=-24+Math.sin(a)*8+Math.sin(T*3+k)*2,way=-Math.sign(Math.sin(a))||1,wag=Math.sin(T*9+k)*2
  c.save();c.translate(x,y);c.scale(way,1);c.fillStyle=INK;c.beginPath();c.ellipse(0,0,7.5,4.6,0,0,2*pi);c.fill();trace([-5,0,-13,-5+wag,-10,wag*.6,-13,5+wag]);c.fill()
  c.fillStyle=k?'#fff6e6':'#ff7a3c';c.beginPath();c.ellipse(0,0,6,3.2,0,0,2*pi);c.fill();trace([-5,0,-11.4,-3.2+wag,-9,wag*.6,-11.4,3.2+wag]);c.fill()
  c.fillStyle=k?'#ff7a3c':'#fff6e6';c.beginPath();c.ellipse(-1,-.6,2.2,1.5,0,0,2*pi);c.fill();c.fillStyle=INK;c.fillRect(3,-1,1.4,1.4);c.restore()
 }
}
// Sol carries his staff everywhere. turn swings it about the hand.
export function staff(ctx:Ctx,x:number,y:number,turn:number){
 const line=(w:number,col:string)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,21);ctx.lineTo(0,-27);ctx.stroke()}
 ctx.save();ctx.translate(x,y);ctx.rotate(turn)
 line(7.4,INK);line(3.4,'#8a552c')
 ctx.fillStyle=INK;ctx.beginPath()
 for(let k=0;k<16;k++){const a=k*pi/8,q=k%2?8.6:14.4;ctx.lineTo(Math.cos(a)*q,-35+Math.sin(a)*q)}
 ctx.fill();ctx.fillStyle='#ffb52e';ctx.beginPath()
 for(let k=0;k<16;k++){const a=k*pi/8,q=k%2?7:11.4;ctx.lineTo(Math.cos(a)*q,-35+Math.sin(a)*q)}
 ctx.fill()
 ctx.fillStyle='#fff3b8';ctx.beginPath();ctx.arc(0,-35,5.4,0,2*pi);ctx.fill()
 ctx.restore()
}
const auras=[cinderAura,vulcanAura,solAura,rippleAura,marinaAura,glacierAura,pyraAura,koiAura]
const figures=new Map<number,Body>()
// Draws one champion with feet at the origin, facing +x. The caller positions, flips and scales.
export function hero(ctx:Ctx,seat:number,skin:number,el:number,t:number,p:Pose={}){
 const code=codeOf(seat,skin),who=champOf(code),dye=el===seat?0:el+1,aura=auras[who]
 c=ctx;T=t;M=colors[el];L=suitOf(code,dye).light
 const air=p.ground===false,moving=!!p.dx,v=p.v||0
 glow(0,-28,50,M+'58')
 if(p.glory){
  // Showcase halo for profile cards and the courier picker.
  glow(0,-30,74,M+'40')
  for(let k=0;k<3;k++){
   const turn=t*(.5+k*.22)*(k%2?-1:1)+k*2
   c.beginPath();c.arc(0,-30,46+k*9,turn,turn+pi*(.9-k*.2));c.strokeStyle=k===1?L+'aa':M+'88';c.lineWidth=k?1.5:2.5;c.stroke()
  }
  for(let k=0;k<10;k++){
   const f=cycle(.28,k,10),a=k*2.4+t*.3,rad=22+f*46
   spark(Math.cos(a)*rad,-30+Math.sin(a)*rad*.9,f<.7?2:1,f<.4?'#fff8dc':M)
  }
 }
 if(!air){c.fillStyle='#02071894';c.beginPath();c.ellipse(0,2,19,4,0,0,2*pi);c.fill()}
 aura(false)
 let b=figures.get(code)
 if(!b){b=body({id:who,skin:code,x:0,y:0,angle:0});figures.set(code,b)}
 b.dye=dye
 const state:State=p.dash?'dash':air?v<-3?'rise':v>3?'fall':'apex':moving?'run':'idle'
 const staffed=who===2&&!p.hand&&!p.spin&&!p.dash,hand=p.hand||(staffed?[15,moving?-22:-19] as [number,number]:undefined)
 stand(b,{state,t,flow:p.dash?1:moving?.75:0,lift:air?Math.max(-1,Math.min(1,v/9)):0,hand,mood:p.mood})
 const tool=p.tool||(staffed?()=>staff(ctx,17,hand![1],moving?.22:Math.sin(t*1.3)*.04):undefined)
 c.save()
 const stretch=air?Math.min(.1,Math.abs(v)*.008):0
 c.translate(p.push||0,0)
 if(p.spin){c.translate(0,-28);c.rotate(p.spin);c.translate(0,28)}
 c.rotate((air?Math.max(-.12,Math.min(.12,v*-.012)):0)+(p.lean||0))
 c.scale((1-stretch*.8)*(p.sx??1),(1+stretch)*(p.sy??1))
 drawStill(c,b,tool)
 c.restore()
 c=ctx
 aura(true)
 if(p.dash)for(let k=0;k<6;k++){c.fillStyle=k%2?M:L;c.fillRect(-24-k*8,-11-k*5,22,2)}
 if(p.ward){ring(0,-27,39,'#f2efff',3);ring(0,-27,43,'#bea6ff',2,p.ward/49)}
}

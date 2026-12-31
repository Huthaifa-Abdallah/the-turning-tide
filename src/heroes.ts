// The six champions, drawn in code. Silhouette says who they are, colour and glow say which
// element they carry, so a courier stays recognisable after trading powers at a shrine.
import {colors} from './sim.ts'
type Ctx=CanvasRenderingContext2D
// lean tilts the body, sx and sy squash or stretch it, spin turns it head over heels and push shifts it forward: the caller's own motion on top of the built-in run, jump and breathing.
// bare leaves out the tool a champion carries and the arm that holds it, for a caller that draws both itself, in motion.
export type Pose={bare?:boolean,dx?:number,ground?:boolean,v?:number,dash?:number,ward?:number,glory?:number,lean?:number,sx?:number,sy?:number,spin?:number,push?:number}
const INK='#0a0f24',CREAM='#fff3d2',SHADE='#f0cc98',GOLD='#ffe298',BRASS='#c98a2e',RICH='#ffcf4a',NIGHT='#071226',WHITE='#ffffff'
// [element][skin] → base, shadow, light
const palettes=[
 [['#f2782b','#b23a1c','#ffc267'],['#a8243a','#5c1127','#ee6a72'],['#f6a724','#bd6412','#ffe27c']],
 [['#20aabf','#0a6a8a','#96eef2'],['#3757c9','#1d2a75','#86a2ff'],['#74cfcc','#2a7f8c','#defff9']]
]
const pi=Math.PI
let c:Ctx,ink=false,T=0,A='',B='',L='',M='',stride=0,lift=0,moving=false,air=false,bare=false
export const tones=(seat:number,skin:number)=>palettes[seat][skin]
// Outlined rectangle. The outline pass runs first for every part, so only the silhouette is inked.
function r(x:number,y:number,w:number,h:number,col:string){
 if(ink){c.fillStyle=INK;c.fillRect(Math.round(x)-2,Math.round(y)-2,w+4,h+4)}
 else{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
}
// Detail rectangle, never outlined.
function d(x:number,y:number,w:number,h:number,col:string){
 if(ink)return
 c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)
}
function trace(p:number[]){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
 c.closePath()
}
function poly(p:number[],col:string){
 trace(p)
 if(ink){c.fillStyle=c.strokeStyle=INK;c.lineWidth=4;c.lineJoin='round';c.fill();c.stroke()}
 else{c.fillStyle=col;c.fill()}
}
function dp(p:number[],col:string){
 if(ink)return
 trace(p);c.fillStyle=col;c.fill()
}
const oct=(x:number,y:number,w:number,h:number,k:number,col:string)=>poly([x+k,y,x+w-k,y,x+w,y+k,x+w,y+h-k,x+w-k,y+h,x+k,y+h,x,y+h-k,x,y+k],col)
const diamond=(x:number,y:number,s:number,col:string)=>poly([x,y-s,x+s,y,x,y+s,x-s,y],col)
const dd=(x:number,y:number,s:number,col:string)=>dp([x,y-s,x+s,y,x,y+s,x-s,y],col)
function star(x:number,y:number,s:number,col:string,turn=0){
 const p:number[]=[]
 for(let j=0;j<10;j++){
  const a=turn-pi/2+j*pi/5,q=j%2?s*.45:s
  p.push(x+Math.cos(a)*q,y+Math.sin(a)*q)
 }
 poly(p,col)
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
// Cloth that hangs at rest, streams behind a run and lifts in a fall.
function tail(x:number,y:number,n:number,len:number,h:number,col:string,phase:number,amp=2.2){
 const step=moving||air?len:len*.5
 for(let k=0;k<n;k++){
  const sag=(moving||air?.8:len*.72)*k-lift*len*.55*k
  r(x-step*(k+1),y+sag+Math.sin(T*9+phase+k*.9)*amp*(k+1)/n,Math.ceil(step)+1,h,col)
 }
}
function legs(boot:string,trim:string,toe=boot){
 const a=air?-3:stride,b=air?4:-stride,up=air?-3:0
 for(const [x,y] of [[-10+a,up],[3+b,0]]){
  r(x,y-9,8,9,boot);r(x+5,y-4,6,4,toe);d(x,y-9,8,2,trim)
 }
}
function openEye(x:number,y:number,iris:string,tall=8){
 d(x,y,5,tall,NIGHT);d(x+1,y+tall-5,3,3,iris);d(x+1,y,2,2,WHITE)
}

function cinder(seat:number){
 const scarf='#d62c47',deep='#8f1630',sway=Math.sin(T*5)*2,flick=Math.sin(T*17)*1.5
 poly([-9,-17,-20,-12,-29,-19+sway,-31,-31+sway,-25,-39+sway,-23,-29+sway,-14,-25],A)
 dp([-31,-31+sway,-25,-39+sway,-23,-30+sway,-27,-25+sway],CREAM)
 dp([-28,-37+sway,-25,-46+sway+flick,-22,-37+sway],L)
 tail(-11,-30,4,6,5,scarf,0);tail(-11,-25,3,6,4,deep,1.7)
 legs('#40202c',BRASS)
 poly([-10,-29,10,-29,15,-9,-15,-9],A)
 dp([-15,-9,15,-9,14.4,-13,-14.4,-13],B)
 for(const x of [-10,-2,6])d(x,-12,4,2,L)
 dp([-9,-29,-6,-29,10,-13,7,-13],'#6e4016')
 r(7,-20,8,10,'#5b3413');d(9,-18,4,6,'#fff6a8');d(8,-21,6,2,BRASS)
 poly([-15,-46,-13,-68,-2,-52],A);poly([4,-52,13,-68,16,-46],A)
 dp([-12,-50,-12,-62,-6,-52],CREAM);dp([7,-52,12,-62,13,-50],CREAM)
 dp([-15,-63,-13,-72-flick,-11,-63],L);dp([11,-63,13,-72+flick,15,-63],L)
 oct(-16,-54,33,30,6,A)
 d(-16,-47,4,17,B);d(-10,-53,12,2,L)
 d(-13,-45,5,2,L);d(-13,-45,2,6,L);d(-10,-41,2,2,L)
 oct(-6,-48,23,21,4,CREAM);d(-5,-30,19,2,SHADE)
 for(const y of [-37,-34])d(-5,y,3,2,'#e0503e')
 d(14,-36,3,2,'#e0503e')
 const wink=(T+seat*.7)%3.4>3
 openEye(0,-44,'#b85a18')
 if(wink){d(9,-40,7,2,NIGHT);d(9,-42,2,2,NIGHT);d(14,-42,2,2,NIGHT)}
 else openEye(10,-44,'#b85a18')
 d(4,-34,8,4,'#7a2030');d(4,-34,8,1,WHITE);d(6,-31,4,1,'#ff9a9a')
 r(-13,-30,27,6,scarf);d(-13,-26,27,2,deep);d(-9,-30,7,2,'#ff7186')
 dd(5,-23,4,GOLD);d(4,-23,2,2,BRASS)
 r(-17,-35,3,7,GOLD);r(16,-36,3,7,GOLD)
}
function cinderAura(front:boolean){
 if(front){glow(11,-15,13,'#fff2a060');return}
 for(let k=0;k<7;k++){
  const f=cycle(.55,k,7),x=-22+((k*37)%34)+Math.sin(T*3+k)*3
  spark(x,-8-f*56,f<.6?3:2,f<.5?'#fff0a8':M)
 }
}

function vulcan(){
 const sway=Math.sin(T*4)*1.5,flick=Math.sin(T*15)*2,cloak='#3b1228'
 poly([-11,-31,-19,-12+sway,-21,-3+sway,-15,-6,-12,-1,-6,-7,-3,-30],cloak)
 dp([-19,-12+sway,-21,-3+sway,-17,-5,-16,-12],'#5c1e38')
 if(!bare){
  poly([-5,-22,-2,-24,-15,-57,-18,-55],'#6b4526')
  r(-28,-66,17,11,'#474c66');d(-28,-66,17,3,'#7c84a6');d(-28,-66,3,11,BRASS);d(-14,-66,3,11,BRASS)
  d(-23,-62,7,4,L)
 }
 poly([-9,-53,-19,-60+flick,-15,-52,-25,-50-flick,-17,-45,-23,-41+flick,-11,-42],L)
 dp([-10,-51,-16,-55+flick,-14,-49,-19,-47-flick,-12,-45],'#fff0a8')
 legs('#2a1422',BRASS,'#4a2136')
 oct(-13,-30,27,22,3,A)
 d(-13,-13,27,3,'#74202c');d(-13,-10,27,2,BRASS)
 dp([-7,-28,9,-28,7,-17,-5,-17],B)
 d(-7,-28,16,2,BRASS)
 dd(1,-22,4,'#fff6a8');dd(1,-22,2,WHITE)
 r(9,-12,3,8,'#c8243c');d(9,-12,3,2,GOLD)
 poly([-20,-24,-18,-33,-6,-34,-5,-24],A);d(-19,-28,13,2,BRASS);d(-18,-32,11,2,L)
 poly([5,-24,6,-34,18,-33,20,-24],A);d(6,-28,13,2,BRASS);d(7,-32,11,2,L)
 if(!bare){r(12,-22,7,7,B);d(12,-22,7,2,BRASS)}
 poly([-16,-36,-21,-29,-12,-28],B)
 oct(-16,-54,33,28,5,A)
 d(-16,-47,4,16,B);d(-11,-53,16,2,L)
 poly([-13,-50,-20,-57,-19,-68,-14,-61,-7,-54],RICH);dp([-19,-68,-14,-61,-12,-56,-17,-60],BRASS)
 poly([8,-54,15,-61,20,-68,21,-57,14,-50],RICH);dp([20,-68,21,-57,18,-55,18,-62],BRASS)
 oct(-5,-46,22,18,3,'#f6ead8');d(-4,-30,18,2,SHADE)
 d(-7,-48,26,4,B);d(-7,-45,26,1,BRASS)
 dp([2,-48,6,-59,10,-48],RICH);dp([4,-48,6,-55,8,-48],L)
 dp([-2,-43,5,-40,5,-38,-2,-41],NIGHT);dp([17,-43,10,-40,10,-38,17,-41],NIGHT)
 d(0,-40,5,4,'#ffcf33');d(11,-40,5,4,'#ffcf33');d(2,-39,2,2,WHITE);d(13,-39,2,2,WHITE)
 d(-1,-35,4,2,'#c8243c');d(13,-35,4,2,'#c8243c')
 d(5,-32,6,2,'#6a2a2c');d(4,-31,2,2,'#6a2a2c');d(10,-31,2,2,'#6a2a2c')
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

function sol(){
 const hat='#6d3fb8',hat2='#472680',hat3='#9a70e2',sway=Math.sin(T*3)*1.2
 r(-8+(air?-2:stride*.6),-3,7,3,'#4a2a16');r(3-(air?-3:stride*.6),-3,7,3,'#4a2a16')
 poly([-8,-29,9,-29,15,-3,-15,-3],A)
 dp([-15,-3,15,-3,14,-8,-14,-8],B);d(-14,-7,28,2,GOLD)
 for(const x of [-9,0,9]){d(x-1,-15,3,3,L);d(x,-18,1,9,L)}
 dp([-8,-29,-3,-29,-10,-9,-13,-9],B)
 if(!bare){
  poly([1,-27,13,-25,19,-17,17,-10,7,-14],L);d(14,-14,5,3,GOLD)
  r(17,-52,3,50,'#7a4a22');d(17,-52,1,50,'#b0733a')
  diamond(18,-58,7,RICH);dd(18,-58,4,'#fff9d8')
  for(let k=0;k<4;k++){const a=T*.8+k*pi/2;d(18+Math.cos(a)*11-1,-58+Math.sin(a)*11-1,3,3,GOLD)}
 }
 r(-11,-31,22,5,hat);dd(3,-28,4,GOLD)
 oct(-14,-52,29,26,5,A);d(-14,-46,4,15,B)
 oct(-6,-47,22,20,4,CREAM);d(-5,-30,18,2,SHADE)
 d(-3,-35,3,2,'#f08a2a');d(-4,-37,2,2,'#f08a2a');d(13,-35,3,2,'#f08a2a')
 for(const x of [-1,9]){d(x,-40,2,3,NIGHT);d(x+1,-42,5,2,NIGHT);d(x+5,-40,2,3,NIGHT)}
 d(6,-33,5,2,'#8d4348');d(10,-35,2,2,'#8d4348')
 poly([-26,-45+sway,-12,-50,14,-51,27,-48-sway,25,-44-sway,-24,-41+sway],hat)
 dp([-26,-45+sway,-24,-41+sway,25,-44-sway,27,-48-sway,24,-46-sway,-23,-43+sway],hat2)
 poly([-13,-49,13,-50,7,-61,-3,-70,-15,-73,-23,-68+sway,-15,-66,-11,-58],hat)
 dp([-13,-49,-11,-58,-15,-66,-23,-68+sway,-15,-73,-9,-66,-6,-56,-7,-49],hat2)
 dp([6,-60,-2,-68,2,-60],hat3)
 d(-12,-53,25,3,RICH);d(-12,-51,25,1,BRASS)
 r(-25,-68+sway,3,7,GOLD)
 star(5,-60,7,RICH,Math.sin(T*2)*.15);dd(5,-60,2,'#fffbe0')
}
function solAura(front:boolean){
 for(let k=0;k<3;k++){
  const a=T*1.7+k*2*pi/3,near=Math.sin(a)>0
  if(near!==front)continue
  const x=Math.cos(a)*29,y=-27+Math.sin(a)*7
  glow(x,y,11,'#ffe27c85');spark(x,y,5,'#fff9d8');spark(x,y,3,'#ffd23a')
 }
 if(front&&!bare)glow(18,-58,17,'#ffe27c70')
}

function ripple(){
 const sway=Math.sin(T*4)*1.5,foam='#e6ffff'
 legs('#0b3a52',L)
 poly([-9,-27,9,-27,16,-7,-16,-7],A)
 dp([-16,-7,16,-7,15,-11,-15,-11],B)
 for(let x=-15;x<14;x+=6){d(x,-9,4,2,foam);d(x+1,-11,2,2,foam)}
 d(-6,-22,2,2,L);d(-8,-19,6,2,L);d(-8,-17,2,2,L)
 poly([-16,-24,-11,-26,-10,-12+sway*.4,-15,-9+sway*.4],A);d(-15,-12,4,2,B)
 if(!bare){poly([9,-26,15,-24,15,-9-sway*.4,10,-11-sway*.4],A);d(10,-12,5,2,B)}
 poly([-6,-52,3,-54,5,-62,1,-69,-6,-73,-11,-70+sway*.5,-6,-66,-6,-60],A)
 dp([-2,-56,1,-62,-1,-68,-4,-70,-2,-64],L)
 oct(-16,-54,33,30,7,A)
 d(-16,-46,4,15,B);d(-9,-53,13,2,L)
 d(-13,-44,6,2,foam);d(-13,-44,2,6,foam);d(-9,-40,2,2,foam)
 oct(-6,-47,23,21,5,CREAM);d(-4,-29,18,2,SHADE)
 for(const x of [-1,10]){
  d(x,-44,6,10,NIGHT);d(x+1,-40,4,5,'#18bfd6');d(x+1,-43,3,3,WHITE);d(x+4,-36,1,1,WHITE)
 }
 d(-5,-34,4,2,'#ffa6a0');d(15,-34,2,2,'#ffa6a0')
 d(-4,-38,2,2,'#2f7fd0');d(16,-38,1,2,'#2f7fd0')
 d(6,-32,3,3,'#8d4348')
 r(-11,-28,23,4,B);d(-11,-28,23,1,L)
 diamond(1,-25,4,BRASS);dd(1,-25,3,'#eaffff');d(0,-27,1,1,WHITE)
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

function marina(){
 const hat='#16204f',hat2='#0c1436',sway=Math.sin(T*4.5)*2,fin=Math.sin(T*6)
 poly([-10,-25,-16,-12+sway,-21,-3+sway-lift*5,-14,-5,-10,-12],B)
 poly([-6,-20,-11,-8-sway,-13,-1-sway-lift*5,-7,-4,-3,-12],B)
 poly([-4,-15,-22,-9,-25,-5,-22,-4,-3,-11],'#8a5a2c');d(-6,-16,4,5,GOLD)
 legs('#3b2416',BRASS,'#573620')
 poly([-11,-29,11,-29,13,-8,-13,-8],A)
 dp([-11,-29,-6,-29,-9,-8,-13,-8],B)
 dp([0,-29,6,-29,3,-20],'#eaf2ff')
 for(const y of [-25,-20,-15])d(5,y,2,2,GOLD)
 dp([-12,-21,-12,-24,13,-13,13,-10],'#6b4424')
 d(1,-18,5,5,GOLD);d(2,-17,3,3,'#6b4424');d(3,-18,1,5,GOLD)
 if(!bare){poly([8,-27,15,-25,16,-13,9,-14],A);d(9,-15,7,2,GOLD);r(10,-13,5,4,CREAM)}
 poly([-13,-43,-24,-48-fin,-21,-40,-25,-34+fin,-13,-33],L)
 dp([-13,-41,-22,-45-fin,-20,-40,-13,-38],'#eaf6ff')
 oct(-15,-52,31,28,6,B)
 poly([15,-42,22,-46-fin,21,-39,23,-35+fin,15,-34],L)
 oct(-7,-47,24,21,4,CREAM);d(-5,-29,19,2,SHADE)
 dp([-7,-47,17,-47,17,-44,8,-45,5,-41,2,-45,-7,-44],B)
 d(-4,-34,3,2,'#3f6fe0');d(-5,-36,2,2,'#3f6fe0')
 d(-1,-41,6,2,NIGHT);d(0,-39,5,5,NIGHT);d(1,-38,2,2,'#5aa2ff')
 d(9,-44,7,2,NIGHT)
 d(10,-40,5,6,NIGHT);d(11,-39,2,2,'#5aa2ff')
 d(2,-32,11,2,'#7a2a3a');d(12,-34,3,2,'#7a2a3a');d(9,-30,3,3,WHITE)
 poly([-26,-56,-15,-50,16,-50,27,-58,18,-58,13,-64,3,-68,-9,-67,-16,-61,-20,-58],hat)
 dp([-16,-61,-9,-67,-5,-60,-8,-52,-15,-52],hat2)
 dp([-26,-56,-15,-50,16,-50,27,-58,25,-60,15,-53,-14,-53,-24,-58],RICH)
 r(-23,-54+sway*.4,3,8,RICH);r(-24,-46+sway*.4,5,5,CREAM)
}
function marinaAura(front:boolean){
 if(front){
  ring(12.5,-37,6,INK,4);ring(12.5,-37,6,RICH,2)
  c.fillStyle=GOLD;for(let k=0;k<3;k++)c.fillRect(17+k,-31+k*3,2,2)
  ring(2,-59,4,RICH,1.5);spark(2,-59,2,RICH)
  for(const a of [0,pi/3,2*pi/3]){
   c.beginPath();c.moveTo(2-Math.cos(a)*6,-59-Math.sin(a)*6);c.lineTo(2+Math.cos(a)*6,-59+Math.sin(a)*6)
   c.strokeStyle=RICH;c.lineWidth=1;c.stroke()
  }
 }
 for(let k=0;k<16;k++){
  const a=T*2.6+k*.42,near=Math.sin(a)>0
  if(near!==front)continue
  const x=Math.cos(a)*24,y=-9+Math.sin(a)*5-k*.9,s=k<4?2:k<12?4:3
  spark(x,y,s,k%4===0?'#eaffff':M+(k<4?'88':'dd'))
 }
}

function glacier(){
 const veil=L,gown='#f4fffc',sway=Math.sin(T*2.6)*1.5,ice='#bfe9ff',ice2='#7fbdf0'
 poly([-14,-47,-20,-24+sway,-18,-9+sway-lift*4,-12,-13,-8,-10,-7,-46],veil)
 dp([-14,-47,-20,-24+sway,-18,-9+sway-lift*4,-16,-22,-12,-44],B)
 poly([-8,-29,9,-29,14,-11,17,0,-17,0,-14,-11],gown)
 dp([-17,0,17,0,15.5,-5,-15.5,-5],A);dp([-8,-29,-3,-29,-10,-5,-15.5,-5,-14,-11],'#d6f0ee')
 for(let x=-15;x<14;x+=6)dp([x,-5,x+3,-10,x+6,-5],A)
 for(const [x,y] of [[-3,-16],[6,-11],[2,-21]]){d(x,y,3,1,ice);d(x+1,y-1,1,3,ice)}
 oct(-14,-32,29,9,3,A);d(-14,-32,29,2,WHITE);d(-14,-25,29,2,B)
 poly([7,-27,15,-25,14,-13,8,-15],A);d(8,-16,6,2,WHITE)
 dd(1,-25,4,WHITE);d(0,-29,2,8,ice);d(-3,-26,8,2,ice)
 oct(-14,-52,29,26,6,veil)
 d(-14,-46,3,14,B)
 oct(-6,-47,22,20,4,'#fdfdf6');d(-4,-29,17,2,'#dfe6e8')
 poly([11,-46,17,-45,17,-22+sway,13,-20+sway],veil);d(14,-22+sway,3,5,ice);d(15,-18+sway,1,3,WHITE)
 for(const x of [0,10]){d(x,-39,6,2,NIGHT);d(x-1,-41,2,2,NIGHT);d(x+5,-41,2,2,NIGHT)}
 d(-3,-35,3,2,'#2b4fa0');d(13,-35,3,2,'#2b4fa0')
 d(5,-33,5,1,'#8d4348');d(4,-34,1,1,'#8d4348');d(10,-34,1,1,'#8d4348')
 poly([-15,-50,-13,-60,-9,-51],ice2)
 poly([-11,-51,-8,-64,-4,-51],ice)
 poly([-4,-52,1,-72,5,-52],ice)
 poly([5,-52,9,-66,12,-51],ice)
 poly([11,-50,15,-60,17,-49],ice2)
 dp([-8,-64,-7,-52,-9,-52],WHITE);dp([1,-72,3,-53,0,-53],WHITE);dp([9,-66,10,-52,8,-52],WHITE)
 r(-13,-53,28,3,'#eaf6ff');d(-13,-51,28,1,ice2)
 dd(2,-50,3,'#5aa2ff');d(2,-51,1,1,WHITE)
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

const bodies=[[cinder,vulcan,sol],[ripple,marina,glacier]] as const
const auras=[[cinderAura,vulcanAura,solAura],[rippleAura,marinaAura,glacierAura]] as const
// Draws one champion with feet at the origin, facing +x. The caller positions, flips and scales.
export function hero(ctx:Ctx,seat:number,skin:number,el:number,t:number,p:Pose={}){
 c=ctx;T=t
 ;[A,B,L]=palettes[el][skin];M=colors[el]
 air=p.ground===false;moving=!!p.dx;bare=!!p.bare
 stride=moving&&!air?Math.round(Math.sin(t*21)*6):0
 lift=air?Math.max(-1,Math.min(1,(p.v||0)/9)):0
 const paint=bodies[seat][skin] as (seat:number)=>void,aura=auras[seat][skin]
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
 if(!air){c.fillStyle='#02071894';c.fillRect(-15,-3,30,4)}
 aura(false)
 c.save()
 // The body is one drawing, so it is brought to life by how it is held: a breath at rest, a lean and a bounce on the run,
 // a stretch on the way up and down, and whatever the caller adds (a landing squash, a roll, a blow, a flinch).
 const rest=!moving&&!air,speed=Math.abs(p.v||0)
 const stretch=air?Math.min(.13,speed*.011):rest?Math.sin(t*2.3+seat)*.016:Math.abs(Math.sin(t*21))*.03
 const sy=(1+stretch)*(p.sy??1),sx=(1-stretch*.8)*(p.sx??1)
 c.translate(p.push||0,air?0:Math.round(Math.sin(t*(moving?21:4)+seat)*(moving?1:1.5)))
 if(p.spin){c.translate(0,-28);c.rotate(p.spin);c.translate(0,28)}
 c.rotate((moving&&!air?.075:air?Math.max(-.12,Math.min(.12,(p.v||0)*-.012)):0)+(p.lean||0))
 c.scale(sx,sy)
 ink=true;paint(seat);ink=false;paint(seat)
 c.restore()
 aura(true)
 if(p.dash)for(let k=0;k<6;k++){c.fillStyle=k%2?M:L;c.fillRect(-24-k*8,-11-k*5,22,2)}
 if(p.ward){ring(0,-27,39,'#f2efff',3);ring(0,-27,43,'#bea6ff',2,p.ward/49)}
}

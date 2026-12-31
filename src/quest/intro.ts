// The two openings of a climb. First the scene of the night Princess Glacier was taken: a film in pictures of its own, large and close,
// nothing like the road. The script is in film.ts and the rules that step through it are in sim.ts; this file paints each picture from the
// beat that is showing, how far it has run and what the leader has clicked, so every player sees the same thing at the same moment.
// Then, when the first stage begins, Morrath is seen on the road itself carrying her off before anyone can move.
import {hero} from '../heroes.ts'
import {armed} from './fighter.ts'
import {heroWho,heroName,heroTint,speaker} from './story.ts'
import {beats,wordsOf,first,SAY,AUTO,DO,DODGE,MASH,STREET,ROOM,DOOR,DUEL,CHASE,RIDGE,BELL} from './film.ts'
import {hash} from './scenery.ts'
import {type S} from './sim.ts'
type Ctx=CanvasRenderingContext2D
// The painter lends its creatures: the Hollow King, a Ren and a Ren brute, each standing on a point at a given height. st is the pose, hit a blow just taken.
export type Cast={king:(c:Ctx,x:number,y:number,tall:number,t:number)=>void,ren:(c:Ctx,x:number,y:number,tall:number,t:number,flip:number,st?:number)=>void,
 brute:(c:Ctx,x:number,y:number,tall:number,t:number,flip:number,st:number,hit:number)=>void}
const pi=Math.PI,DISPLAY='Grenze,Georgia,serif',BODY='"Outfit Variable",sans-serif',LABEL='"Space Grotesk Variable",sans-serif',INK='#0a0f24'
const glow=(c:Ctx,x:number,y:number,r:number,col:string)=>{if(!(r>0))return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
const shape=(c:Ctx,p:number[],col:string)=>{c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.closePath();c.fill()}
const grad=(c:Ctx,y0:number,y1:number,stops:[number,string][])=>{const g=c.createLinearGradient(0,y0,0,y1);for(const [u,col] of stops)g.addColorStop(u,col);return g}
const ease=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
const stars=(c:Ctx,t:number,n:number,low:number)=>{for(let k=0;k<n;k++){const s=hash(k,5)>.8?3:2;c.globalAlpha=.3+.5*Math.abs(Math.sin(t*(.6+hash(k,7))+k));c.fillStyle='#fff6e0';c.fillRect(Math.round(hash(k,11)*1280),Math.round(hash(k,23)*low),s,s)}c.globalAlpha=1}
const moon=(c:Ctx,x:number,y:number,r:number)=>{glow(c,x,y,r*3.4,'#dfe9ff38');c.fillStyle='#f4f0e0';c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();c.fillStyle='#dcd6c4';for(const [dx,dy,q] of [[-.3,-.28,.17],[.32,.3,.24],[-.12,.44,.11]]){c.beginPath();c.arc(x+dx*r,y+dy*r,q*r,0,2*pi);c.fill()}}
const ridgeLine=(c:Ctx,base:number,a:number,b:number,q:number,col:string)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,720);for(let x=0;x<=1280;x+=16)c.lineTo(x,base+a*Math.sin(x*.004+q)+b*Math.sin(x*.013+q*2.1));c.lineTo(1280,720);c.fill()}
// A champion, large: with a weapon in hand when hold is given.
const person=(c:Ctx,h:number,x:number,y:number,scale:number,t:number,face=1,pose:object={},hold:null|{age:number,total:number,combo:number,heavy:boolean}=null)=>{
 c.save();c.translate(x,y);c.scale(scale*face,scale)
 if(h<0)hero(c,1,2,1,t,pose);else if(hold)armed(c,h,t,{ground:true,...pose},hold);else hero(c,heroWho[h][0],heroWho[h][1],heroWho[h][0],t,pose)
 c.restore()
}
const REST={age:-1,total:27,combo:0,heavy:false}
const lamp=(c:Ctx,x:number,y:number,k:number,lit:boolean,t:number)=>{
 c.fillStyle=INK;c.fillRect(x-5*k,y-150*k,10*k,150*k);c.fillStyle='#3a4468';c.fillRect(x-3*k,y-148*k,6*k,148*k);c.fillStyle=INK;c.fillRect(x-15*k,y-186*k,30*k,40*k)
 c.fillStyle=lit?'#ffe9a0':'#222a44';c.fillRect(x-11*k,y-182*k,22*k,32*k);shape(c,[x-19*k,y-186*k,x,y-204*k,x+19*k,y-186*k],'#3a4468')
 if(lit)glow(c,x,y-166*k,190*k+Math.sin(t*5+x)*6,'#ffd98a40')
}
// Ripple's house, seen from the street: stone, a roof the colour of deep water, a round window and a drop carved over the door. open is how far the door stands open.
function house(c:Ctx,x:number,y:number,k:number,open:number,t:number){
 const R=(a:number,b:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x+a*k,y+b*k,w*k,h*k)}
 R(-156,-196,312,196,INK);R(-152,-192,304,192,'#2c3f6a')
 for(let row=0;row<8;row++)for(let col=0;col<7;col++)R(-150+col*46+(row%2?23:0),-190+row*25,42,3,'#22325a')
 shape(c,[x-190*k,y-186*k,x-124*k,y-290*k,x+124*k,y-290*k,x+190*k,y-186*k],INK);shape(c,[x-181*k,y-190*k,x-120*k,y-284*k,x+120*k,y-284*k,x+181*k,y-190*k],'#1c6f86')
 shape(c,[x-120*k,y-284*k,x+120*k,y-284*k,x+128*k,y-272*k,x-128*k,y-272*k],'#3aa0b8')
 c.fillStyle='#155a70';for(let q=0;q<9;q++){c.beginPath();c.arc(x+(-164+q*41)*k,y-190*k,20*k,pi,0);c.fill()}
 R(70,-330,40,60,INK);R(74,-326,32,56,'#2c3f6a')
 for(let q=0;q<3;q++){const f=(t*.3+q/3)%1;c.fillStyle='#c9d3e6';c.globalAlpha=(1-f)*.4;c.beginPath();c.arc(x+(90+Math.sin(t*.8+q*2+f*3)*10)*k,y-(334+f*90)*k,(8+f*12)*k,0,2*pi);c.fill();c.globalAlpha=1}
 const wx=x+92*k,wy=y-110*k
 glow(c,wx,wy,120*k,'#ffd98a33');c.fillStyle=INK;c.beginPath();c.arc(wx,wy,36*k,0,2*pi);c.fill();c.fillStyle='#ffd98a';c.beginPath();c.arc(wx,wy,31*k,0,2*pi);c.fill()
 c.fillStyle=INK;c.fillRect(wx-2*k,wy-32*k,4*k,64*k);c.fillRect(wx-32*k,wy-2*k,64*k,4*k)
 R(-40,-112,80,112,INK);R(-34,-106,68,106,'#ffd98a')
 if(open>0){glow(c,x,y-50*k,200*k*open,'#ffd98a55');c.fillStyle='#ffd98a33';c.beginPath();c.moveTo(x-34*k,y);c.lineTo(x+34*k,y);c.lineTo(x+(34+110*open)*k,y+16*k);c.lineTo(x-(34+110*open)*k,y+16*k);c.fill()}
 const shut=68*(1-open);R(-34,-106,shut,106,'#5a3a22');for(let q=0;q<3;q++)if(q*22+5<shut)R(-34+q*22+5,-102,3,98,'#7a5230')
 if(shut>56){c.fillStyle='#ffd98a';c.beginPath();c.arc(x+22*k,y-52*k,4.5*k,0,2*pi);c.fill()}
 shape(c,[x,y-152*k,x+11*k,y-132*k,x,y-120*k,x-11*k,y-132*k],'#55eeff')
}
// ---- the pictures ----
function street(c:Ctx,s:S,r:number,u:number,t:number){
 c.fillStyle=grad(c,0,720,[[0,'#060a22'],[.5,'#16225a'],[.8,'#2a3a80'],[1,'#3a4c94']]);c.fillRect(0,0,1280,720)
 stars(c,t,70,360);moon(c,250,170,58)
 // Hollowhorn far off, under its ring of cloud, and the roofs of the valley.
 shape(c,[640,520,860,250,900,290,960,190,1010,260,1060,230,1280,470,1280,520],'#101a48');for(const [x,y,rx] of [[960,190,90],[930,180,46],[1000,200,56]]){c.fillStyle='#231650';c.beginPath();c.ellipse(x,y,rx,12,0,0,2*pi);c.fill()}
 ridgeLine(c,430,24,10,1,'#0d1640')
 for(let q=0;q<7;q++){const x=40+q*92+hash(q,3)*30,h=60+hash(q,5)*40;c.fillStyle='#0a1236';c.fillRect(x,470-h,64,h);shape(c,[x-6,470-h,x+32,440-h-20,x+70,470-h],'#0a1236');if(hash(q,9)>.4){c.fillStyle='#ffd98a';c.fillRect(x+22,490-h,12,14)}}
 c.fillStyle=grad(c,520,720,[[0,'#1c2850'],[1,'#0b1230']]);c.fillRect(0,520,1280,200)
 c.fillStyle='#2a3868';for(let q=0;q<40;q++)c.fillRect(hash(q,2)*1280,530+hash(q,4)*150,26+hash(q,6)*30,4)
 lamp(c,210,540,1,true,t);lamp(c,640,540,1,true,t)
 const knock=r===3?(s.clk?(u-s.sca)/110:0):r>3?1:0
 house(c,960,540,1.25,ease((knock-.3)/.25),t)
 // The princess and her watchman walk up the street. He stops at the lamp; she goes on to the door.
 const walk=r===0?ease(u/300):1,gx=r<3?180+walk*440:620+ease(r===3?u/50:1)*250,vx=60+walk*340
 person(c,1,vx,560,3.3,t,1,{dx:r===0&&walk<1?1:0},REST)
 const gone=ease((knock-.55)/.3)
 if(gone<1){c.globalAlpha=1-gone;person(c,-1,gx+gone*60,560,3.3,t,1,{dx:(r===0&&walk<1)||(r===3&&u<50)||knock>.5?1:0});c.globalAlpha=1}
 if(r===3&&s.clk){const v=u-s.sca;for(let q=0;q<2;q++){const a=(v-q*14)/16;if(a>0&&a<1){c.strokeStyle='#fff6c8';c.lineWidth=5*(1-a);c.beginPath();c.arc(930,430,14+a*34,0,2*pi);c.stroke()}}}
}
function room(c:Ctx,s:S,r:number,u:number,t:number){
 // Inside it is all wood and candlelight.
 c.fillStyle=grad(c,0,720,[[0,'#2a1c16'],[.6,'#4a3022'],[1,'#2a1a12']]);c.fillRect(0,0,1280,720)
 c.fillStyle='#00000030';for(let x=0;x<1280;x+=92)c.fillRect(x,0,4,520)
 c.fillStyle='#1e130d';c.fillRect(0,520,1280,200);c.fillStyle='#3a2518';for(let x=-40;x<1280;x+=150)c.fillRect(x+(x%300?40:0),540,120,6)
 // The window, with the moon in it and a string of shells.
 c.fillStyle=INK;c.fillRect(130,130,220,200);c.fillStyle='#16225a';c.fillRect(140,140,200,180);moon(c,270,210,30);c.fillStyle=INK;c.fillRect(236,140,8,180);c.fillRect(140,226,200,8)
 for(let q=0;q<5;q++){const x=170+q*36,sw=Math.sin(t*1.4+q)*4;c.strokeStyle='#c9a55a';c.lineWidth=2;c.beginPath();c.moveTo(x,140);c.lineTo(x+sw,176+q%2*18);c.stroke();c.fillStyle=q%2?'#ffd0e4':'#bff3ff';c.beginPath();c.arc(x+sw,182+q%2*18,7,0,2*pi);c.fill()}
 c.fillStyle='#5a3a22';c.fillRect(840,170,330,12);for(let q=0;q<5;q++){c.fillStyle=['#55eeff','#7fb2ff','#bff3ff','#3aa0b8','#96eef2'][q];c.fillRect(860+q*60,130+q%2*10,34,40-q%2*10);c.fillStyle='#c9a55a';c.fillRect(864+q*60,124+q%2*10,26,8)}
 const cool=r===1?(s.clk?ease((u-s.sca)/70):0):r>1?1:0,flick=Math.sin(t*17)*3
 // The bed, and Ripple in it with the blanket up to his chin.
 c.fillStyle=INK;c.fillRect(250,330,34,210);c.fillRect(250,440,760,100);c.fillStyle='#6a4a2a';c.fillRect(256,336,22,200);c.fillRect(256,446,748,88)
 c.fillStyle='#f1e6cf';c.fillRect(290,410,700,60);c.fillStyle='#fff6e0';c.beginPath();c.ellipse(396,462,104,50,0,0,2*pi);c.fill()
 c.save();c.translate(540,452);c.rotate(-pi/2+Math.sin(t*1.6)*.012);c.scale(3.2,3.2);hero(c,1,0,1,t*.4,{});c.restore()
 c.fillStyle=INK;c.fillRect(444,386,570,126);c.fillStyle='#1f8fa6';c.fillRect(450,392,558,114);c.fillStyle='#3ab8cc';for(let x=456;x<1000;x+=60){c.beginPath();c.arc(x+30,406,30,0,pi);c.fill()}
 c.fillStyle='#167a90';c.fillRect(450,478,558,28)
 // A fever: flushed, a wet cloth on his brow, drops of sweat. Her cold takes it away.
 const hx=412,hy=452
 if(cool<1){c.globalAlpha=1-cool;c.fillStyle='#ff6a7a';c.fillRect(hx-8,hy-36,14,9);c.fillRect(hx+22,hy-34,11,8);for(let q=0;q<3;q++){const f=(t*.5+q/3)%1;c.fillStyle='#bff3ff';c.fillRect(hx-70-q*14,hy-84+f*50,5,9)}c.globalAlpha=1}
 c.fillStyle=INK;c.fillRect(hx-50,hy-34,22,66);c.fillStyle=cool>.5?'#e6ffff':'#dfe9ff';c.fillRect(hx-47,hy-31,16,60)
 if(cool>0){glow(c,hx-38,hy,120*cool,'#bff3ff66');c.fillStyle='#ffffff';for(let q=0;q<6;q++){const a=q*1.05+t;c.fillRect(hx-38+Math.cos(a)*(30+q*5),hy+Math.sin(a)*(24+q*3),4,4)}}
 if(r>=2){c.font='900 30px '+DISPLAY;c.fillStyle='#bff3ff';c.textAlign='center';for(let q=0;q<3;q++){const f=(t*.35+q/3)%1;c.globalAlpha=1-f;c.fillText('z',hx+30+q*18+f*20,hy-70-f*70)}c.globalAlpha=1}
 // The candle on the table beside him.
 c.fillStyle='#5a3a22';c.fillRect(1040,420,150,14);c.fillRect(1060,434,12,100);c.fillRect(1160,434,12,100);c.fillStyle='#f4ead2';c.fillRect(1104,370,18,50)
 glow(c,1113,350,260+flick*4,'#ffd98a44');shape(c,[1104,368,1113+flick,330,1122,368],'#ff9a3a');shape(c,[1109,368,1113+flick*.6,346,1117,368],'#fff6c8')
 // The princess at his bedside. When she cools his brow the cold runs from her hand to him.
 person(c,-1,1010,548,3.8,t,-1,{})
 if(r===1&&s.clk){const v=(u-s.sca)/70;for(let q=0;q<14;q++){const f=v*1.4-q*.05;if(f>0&&f<1){c.fillStyle=q%2?'#ffffff':'#bff3ff';c.fillRect(950-f*(950-hx+38)+Math.sin(q*2+f*9)*14,430+f*(hy-430)-Math.sin(f*pi)*70,6,6)}}}
}
function doorway(c:Ctx,s:S,r:number,u:number,t:number,cast:Cast){
 c.fillStyle=grad(c,0,720,[[0,'#050818'],[.55,'#121c4c'],[1,'#23326e']]);c.fillRect(0,0,1280,720)
 stars(c,t,50,340);moon(c,1080,130,44);ridgeLine(c,440,20,8,2,'#0a1236')
 c.fillStyle=grad(c,540,720,[[0,'#1a2446'],[1,'#0a1026']]);c.fillRect(0,540,1280,180)
 // The lamps down the street go out one after another, the far ones first.
 const out=r===1?u:r>1?999:-1
 ;[[1180,.5,30],[1010,.62,65],[820,.78,100],[590,1,135]].forEach(([x,k,at])=>lamp(c,x,548,k,out<at,t))
 house(c,250,560,1.5,r===0?1-ease(u/90):0,t)
 const dark=r===1?ease(u/190)*.4:r>1?.4:0
 if(dark){c.fillStyle='rgba(3,5,16,'+dark+')';c.fillRect(0,0,1280,720)}
 // Eyes open in the dark, a pair at a time.
 const eyes=r===3?Math.min(16,Math.floor(u/8)+(s.clk?8:0)):r===4?Math.max(0,16-Math.floor(u/8)):r<3?0:0
 for(let q=0;q<eyes;q++){const x=480+hash(q,3)*760,y=250+hash(q,8)*260;if(Math.sin(t*1.3+q*1.9)>-.7){c.fillStyle='#e9dcff';c.globalAlpha=.55+.3*hash(q,2);c.fillRect(x,y,6,10);c.fillRect(x+16,y,6,10);c.globalAlpha=1}}
 const ring=r===4?u:r>4?999:0,held=ease((ring-150)/70),gx=520,gy=566-held*70
 const half=(front:boolean)=>{for(let q=0;q<8;q++){
  const a=q/8*6.283+.3,near=Math.sin(a)>0
  if(near!==front||!ring)continue
  const up=ease((ring-q*12)/50),close=ease((ring-90)/90),x=gx+Math.cos(a)*(330-close*190),y=gy+60+Math.sin(a)*34+(1-up)*120
  c.globalAlpha=up;cast.ren(c,x,y+held*70,250,t+q,x<gx?1:-1,ring>140&&ring<240?1:0);c.globalAlpha=1
 }}
 half(false)
 c.save();c.translate(gx,gy);c.rotate(held*(-.2+Math.sin(t*8)*.08));c.scale(-4,4);hero(c,1,2,1,t,{ground:held<.4,v:held?2:0});c.restore()
 half(true)
 // Vulcan turns to the dark, and brings his hammer up.
 const ready=(r===3&&s.clk)||r>3,rush=r===4?ease((u-150)/60):r>4?1:0
 person(c,1,930-rush*150,566,4,t,-1,{dx:r===4&&u>150&&u<210?1:0,lean:ready?-.06:0},ready?{age:1,total:27,combo:0,heavy:true}:REST)
}
// Where the two of them stand in the fight. They change sides each time the big one's rush is dodged, or is not.
function duel(c:Ctx,s:S,r:number,u:number,t:number,cast:Cast){
 c.fillStyle=grad(c,0,720,[[0,'#04061a'],[.6,'#151c50'],[1,'#2a2e70']]);c.fillRect(0,0,1280,720)
 stars(c,t,40,300);moon(c,640,250,150);ridgeLine(c,470,18,8,3,'#080e2c')
 for(const x of [110,1170]){lamp(c,x,560,1,false,t)}
 c.fillStyle=grad(c,556,720,[[0,'#1a2040'],[1,'#080c20']]);c.fillRect(0,556,1280,164)
 // Far down the street the others are carrying her away, smaller with every beat.
 const far=Math.min(1,(r+u/400)/7),fx=900+far*250,fs=.9-far*.5
 for(let q=0;q<4;q++)cast.ren(c,fx+(q-1.5)*46*fs,520-far*40+Math.sin(t*2+q)*6,110*fs,t+q,1)
 glow(c,fx,470-far*40,70*fs,'#bff3ff88');c.save();c.translate(fx,500-far*40);c.rotate(-.4);c.scale(-1.6*fs,1.6*fs);hero(c,1,2,1,t,{ground:false,v:2});c.restore()
 const A=[330,930],B=[880,300]
 let vx=A[0],bx=A[1],vf=1,st=0,hit=0,by=560,vpose:object={},hold:any=REST,alpha=1,shake=0
 const blow=(age:number,n:number)=>({age,total:27,combo:n%3===0?0:n%3,heavy:n%3===0})
 // A rush: it shakes, comes straight through, and stands dazed where it stops. Vulcan rolls under it, or is thrown.
 const rush=(from:number[],to:number[])=>{
  vx=from[0];bx=from[1];vf=from[0]<from[1]?1:-1
  if(!s.ok){st=1;shake=Math.sin(t*60)*3;return}
  const v=(u-s.sca)/80,go=ease(v/.4)
  bx=from[1]+(to[1]-from[1])*go;st=v<.4?2:3
  if(s.ok===1){vx=from[0]+(to[0]-from[0])*ease(v/.5);vpose={spin:v<.5?v/.5*6.283*vf:0,sx:v<.5?.86:1,sy:v<.5?.86:1}}
  else{const back=ease(v/.3);vx=from[0]+(to[0]-from[0])*ease((v-.5)/.5)-vf*120*Math.sin(Math.min(1,v/.5)*pi);vpose={lean:-.5*(1-ease((v-.3)/.4))*1,ground:back>=1};if(v<.25)c.filter='brightness(2.2)'}
  if(v>.6)vf=to[0]<to[1]?1:-1
 }
 if(r===0){const drop=Math.min(1,u/55);by=560-(1-drop*drop)*620+(u>55?-Math.abs(Math.sin((u-55)*.2))*26*Math.exp(-(u-55)/30):0);st=u>100?1:0;shake=u>55&&u<80?(80-u)*.4:0}
 else if(r===1)st=0
 else if(r===2)rush(A,B)
 else if(r===3||r===4){vx=B[0];bx=B[1];vf=-1;st=r===3&&s.clk<3?3:0
  if(r===3&&s.clk){const age=u-s.sca;hold=blow(age,s.clk);hit=Math.max(0,8-age);vpose={lean:Math.sin(Math.min(1,age/10)*pi)*.3,push:Math.sin(Math.min(1,age/10)*pi)*10};bx-=hit*3}}
 else if(r===5)rush(B,A)
 else{st=3
  if(s.clk){const age=u-s.sca,done=s.clk>=beats[first(DUEL)+6].n;hold=blow(done?Math.min(age,9):age,done?3:s.clk);hit=done?8:Math.max(0,8-age);vpose={lean:Math.sin(Math.min(1,age/10)*pi)*.3,push:10};bx+=hit*3
   if(done){alpha=1-ease(age/70);shake=Math.max(0,20-age)*.5}}}
 c.save();c.translate(shake,0)
 const bf=bx>vx?-1:1
 if(alpha>0){c.globalAlpha=alpha;cast.brute(c,bx,by,440*(1+(1-alpha)*.3),t,bf,st,hit);c.globalAlpha=1}
 c.save();person(c,1,vx,560,4.2,t,vf,{ground:true,...vpose},hold);c.restore();c.filter='none'
 c.restore()
 // The ring that closes on him before each rush.
 if((r===2||r===5)&&!s.ok&&u>18){const len=beats[first(DUEL)+r].len,left=1-(u-18)/(len-18);c.strokeStyle='#ff4a5a';c.lineWidth=6;c.beginPath();c.arc(vx,430,70+left*150,0,2*pi);c.stroke();c.strokeStyle='#fff1cb';c.lineWidth=3;c.beginPath();c.arc(vx,430,70,0,2*pi);c.stroke()}
 if((r===2||r===5)&&s.ok){const v=(u-s.sca)/50;if(v<1){c.globalAlpha=1-v;c.font='900 46px '+DISPLAY;c.textAlign='center';c.fillStyle=s.ok===1?'#8dffb0':'#ff7a8a';c.strokeStyle=INK;c.lineWidth=8;c.lineJoin='round';c.strokeText(s.ok===1?'Dodged!':'Too slow!',vx,300-v*40);c.fillText(s.ok===1?'Dodged!':'Too slow!',vx,300-v*40);c.globalAlpha=1}}
 // Each blow of the hammer: a burst where it lands.
 if(hit>0&&r!==2&&r!==5){const a=1-hit/8;c.globalAlpha=1-a;glow(c,bx,400,120+a*120,'#ffd98acc');c.strokeStyle='#fff1cb';c.lineWidth=6;for(let q=0;q<8;q++){const an=q*pi/4+.3;c.beginPath();c.moveTo(bx+Math.cos(an)*(60+a*80),400+Math.sin(an)*(60+a*80));c.lineTo(bx+Math.cos(an)*(100+a*120),400+Math.sin(an)*(100+a*120));c.stroke()}c.globalAlpha=1}
 if(r===6&&alpha<1){const v=1-alpha;for(let q=0;q<3;q++){c.strokeStyle=q?'#ffd98a':'#ff8a5a';c.lineWidth=8*(1-v);c.beginPath();c.ellipse(bx,556,v*(260+q*120),v*(40+q*18),0,0,2*pi);c.stroke()}for(let q=0;q<24;q++){c.fillStyle=q%2?'#b9a0ff':'#1a1030';c.globalAlpha=1-v;c.fillRect(bx+Math.cos(q*1.7)*v*(120+q*14),380+Math.sin(q*2.3)*v*(90+q*9)-v*60,10,10)}c.globalAlpha=1}
 // How much is left of the big one.
 const total=11,done=r<3?0:r===3?s.clk:r<6?3:3+s.clk
 c.fillStyle='#04071acc';c.fillRect(390,92,500,30);c.fillStyle='#ff4a8a';c.fillRect(394,96,492*Math.max(0,1-done/total),22);c.fillStyle='#fff';c.font='800 15px '+LABEL;c.textAlign='center';c.fillText('Ren brute',640,113)
}
function chase(c:Ctx,s:S,r:number,u:number,t:number,cast:Cast){
 c.fillStyle=grad(c,0,720,[[0,'#04061a'],[.6,'#121a4c'],[1,'#262c6a']]);c.fillRect(0,0,1280,720)
 const run=r?s.clk:0,speed=9+run*5,go=t*60*speed
 stars(c,t,40,300);moon(c,980,170,70)
 for(let q=0;q<5;q++){const x=((q*340-go*.25)%1700+1700)%1700-200;c.fillStyle='#0a1236';c.fillRect(x,400,90,160);shape(c,[x-10,400,x+45,350,x+100,400],'#0a1236')}
 c.fillStyle=grad(c,556,720,[[0,'#1a2040'],[1,'#080c20']]);c.fillRect(0,556,1280,164)
 c.fillStyle='#2a3468';for(let q=0;q<26;q++){const x=((hash(q,2)*1600-go)%1600+1600)%1600-160;c.fillRect(x,570+hash(q,4)*130,60+speed*6,4)}
 for(let q=0;q<4;q++){const x=((q*520-go*.7)%2080+2080)%2080-300;lamp(c,x,560,1,false,t)}
 // They are ahead of him with her, and at the last they lift away from the road.
 const near=run/4,last=r&&s.clk>=4?ease((u-s.sca)/50):0,fx=1120-near*260,fs=.5+near*.3,fy=520-last*230
 for(let q=0;q<5;q++)cast.ren(c,fx+(q-2)*50*fs,fy+Math.sin(t*3+q)*8,120*fs,t+q,1,2)
 glow(c,fx,fy-50,90*fs,'#bff3ff88');c.save();c.translate(fx,fy-20);c.rotate(-.4+Math.sin(t*8)*.08);c.scale(-1.8*fs,1.8*fs);hero(c,1,2,1,t,{ground:false,v:2});c.restore()
 const burst=r&&s.clk?Math.max(0,1-(u-s.sca)/24):0
 c.strokeStyle='#bfe0ff';c.lineWidth=4;for(let q=0;q<7+run*2;q++){const y=330+hash(q,5)*220,x=((hash(q,7)*900-go*1.4)%900+900)%900;c.globalAlpha=.25+burst*.5;c.beginPath();c.moveTo(x,y);c.lineTo(x-60-speed*5,y);c.stroke()}
 c.globalAlpha=1
 person(c,1,400+run*26+burst*18,560,4.2,t*(1+run*.12),1,{dx:1,lean:.08+burst*.14},REST)
}
function ridge(c:Ctx,s:S,r:number,u:number,t:number,cast:Cast){
 c.fillStyle=grad(c,0,720,[[0,'#03051a'],[.5,'#101850'],[.86,'#2a2a70'],[1,'#3a2a60']]);c.fillRect(0,0,1280,720)
 stars(c,t,60,380);moon(c,820,300,190)
 // His shadow comes up behind the ridge, against the moon. Only the shape, and two eyes.
 const up=r===0?ease(u/200):1,x=840,y=640+(1-up)*330,tall=470,k=tall/360,ey=y-tall/2-108*k,flare=r===3?1:0
 c.save();c.filter='brightness(0)';cast.king(c,x,y,tall,t);c.filter='none'
 const fl=.75+.25*Math.sin(t*7)+flare*.5
 glow(c,x-22*k,ey,34*fl,'#fff6e0');glow(c,x+24*k,ey,46*fl,'#ff3a6a');c.fillStyle='#fff6e0';c.fillRect(x-22*k-5,ey-6,10,12);c.fillStyle='#ff3a6a';c.fillRect(x+24*k-6,ey-7,12,14);c.restore()
 shape(c,[0,720,0,600,160,560,330,590,470,520,640,500,800,530,980,470,1130,500,1280,440,1280,720],'#04050f')
 // The Rens carry her up the slope to him: a small cold light among them.
 const way=Math.min(1,(r+u/300)/3.2),lx=420+way*330,ly=545-way*70
 for(let q=0;q<5;q++)cast.ren(c,lx+(q-2)*26,ly+Math.sin(t*2+q)*4,54,t+q,1)
 glow(c,lx,ly-34,46*(1-ease((way-.85)/.15)),'#bff3ffaa')
 // Far to the east the sky is only a little less black. Morning is hours away.
 if(r>=3){c.fillStyle=grad(c,560,720,[[0,'#ff9a5a00'],[1,'#ff9a5a26']]);c.fillRect(0,560,420,160)}
 // Vulcan, at the valley's edge, with his back half turned to us.
 c.save();c.filter='brightness(.45)';person(c,1,210,668,3.4,t,1,{},REST);c.restore();c.filter='none'
}
function bell(c:Ctx,s:S,r:number,u:number,t:number){
 c.fillStyle=grad(c,0,720,[[0,'#050820'],[.6,'#141e56'],[1,'#26347a']]);c.fillRect(0,0,1280,720)
 stars(c,t,60,340);moon(c,1100,130,46);ridgeLine(c,450,20,8,2,'#0a1236')
 const rung=r?3:s.clk,age=r?999:u-s.sca
 // Houses round the square. Their windows light as the bell wakes the valley.
 for(let q=0;q<8;q++){const x=520+q*100,h=120+hash(q,5)*70;c.fillStyle='#0d1640';c.fillRect(x,540-h,84,h);shape(c,[x-8,540-h,x+42,500-h-10,x+92,540-h],'#0d1640');for(let w=0;w<2;w++)if(q*2+w<rung*6){c.fillStyle='#ffd98a';c.fillRect(x+14+w*34,560-h,16,20);glow(c,x+22+w*34,570-h,40,'#ffd98a33')}}
 c.fillStyle=grad(c,540,720,[[0,'#1c2850'],[1,'#0b1230']]);c.fillRect(0,540,1280,180)
 // The bell tower, and the bell swinging in it.
 c.fillStyle=INK;c.fillRect(154,120,172,430);c.fillStyle='#2c3f6a';c.fillRect(160,126,160,424);c.fillStyle='#22325a';for(let q=0;q<9;q++)c.fillRect(162,300+q*28,156,3)
 shape(c,[134,126,240,30,346,126],INK);shape(c,[144,122,240,40,336,122],'#1c6f86')
 c.fillStyle='#050818';c.fillRect(186,150,108,120)
 const swing=age<200?Math.sin(age*.22)*Math.exp(-age/46)*.7:0
 c.save();c.translate(240,158);c.rotate(swing);shape(c,[-30,70,-22,16,0,4,22,16,30,70],'#dba63f');shape(c,[-30,70,30,70,34,80,-34,80],'#a06c1c');c.fillStyle='#fff1b8';c.fillRect(-12,22,6,36);c.fillStyle='#6a4a1c';c.beginPath();c.arc(swing*-40,84,7,0,2*pi);c.fill();c.restore()
 if(age<60&&rung){for(let q=0;q<3;q++){const a=age/60+q*.2;if(a<1){c.strokeStyle='#ffe298';c.globalAlpha=1-a;c.lineWidth=5;c.beginPath();c.arc(240,210,40+a*260,-.9,.9);c.stroke();c.beginPath();c.arc(240,210,40+a*260,pi-.9,pi+.9);c.stroke()}}c.globalAlpha=1}
 // Vulcan on the rope, and the champions who come at the sound of it.
 const pull=age<30?Math.sin(age/30*pi):0
 c.strokeStyle='#c9a55a';c.lineWidth=4;c.beginPath();c.moveTo(240,240);c.lineTo(380-pull*6,440+pull*30);c.stroke()
 const party=s.p.map(p=>p.h),others=party.filter(h=>h!==1),hurt=!party.includes(1)
 person(c,1,400,560,3.6,t,r?1:-1,{lean:r&&hurt?.16:pull*.14},r&&!hurt?REST:null)
 others.forEach((h,j)=>{
  const due=(j+1)/others.length*3,come=r?1:ease((s.clk-due+1)+(s.clk>=due?age/50:0)-.999)
  if(come<=0)return
  const x=640+j*130+(1-come)*700
  person(c,h,x,566,3.6,t+h,-1,{dx:come<1?1:0},REST)
 })
}
function title(c:Ctx,s:S,u:number,t:number){
 c.fillStyle='#040610';c.fillRect(0,0,1280,720)
 const a=Math.min(1,u/50,(260-u)/40);c.globalAlpha=Math.max(0,a);c.textAlign='center'
 c.fillStyle=grad(c,470,720,[[0,'#ff9a5a00'],[1,'#ff9a5a22']]);c.fillRect(0,470,1280,250)
 const g=c.createLinearGradient(300,0,980,0);g.addColorStop(0,'#ff7a3c');g.addColorStop(.5,'#f4f0e8');g.addColorStop(1,'#4fe0f5')
 c.font='900 84px '+DISPLAY;c.fillStyle=g;c.fillText('THE ROAD TO HOLLOWHORN',640,330);c.fillRect(330,352,620,4)
 c.font='500 26px '+BODY;c.fillStyle='#f4f0e8';c.fillText('One night. Eight stages. Reach the top before the sun.',640,404)
 // The party sets out along the bottom of the screen.
 s.p.forEach((p,j)=>person(c,p.h,-80+u*3.2-j*110,650,2.4,t+j,1,{dx:1},REST))
 c.globalAlpha=1
}
// The words under the picture. They type themselves out, and wait to be read.
function words(c:Ctx,s:S,k:number,u:number){
 const b=beats[k],text=wordsOf(s.p.map(p=>p.h),b),shown=text.slice(0,Math.max(0,Math.floor((u-6)/1.7))),done=shown.length>=text.length
 const who=b.who==='#1'?[heroName[1],heroTint[1]]:b.who==='a'?[heroName[s.p[0].h],heroTint[s.p[0].h]]:b.who?speaker[b.who]:null
 c.fillStyle=grad(c,520,720,[[0,'#04061000'],[.3,'#040610d8'],[1,'#040610f8']]);c.fillRect(0,520,1280,200)
 c.textAlign='center'
 if(who){c.font='800 16px '+LABEL;c.fillStyle=who[1];c.fillText(who[0].toUpperCase().split('').join('\u2009'),640,592)}
 c.font=(who?'600 ':'500 italic ')+'28px '+BODY;c.fillStyle=who?'#f4f0e8':'#c9d3e6'
 const rows:string[]=[];let row=''
 for(const w of text.split(' ')){if(c.measureText(row+' '+w).width>980&&row){rows.push(row);row=w}else row=row?row+' '+w:w}
 rows.push(row)
 let left=shown.length,y=who?630:620
 for(const line of rows){const part=line.slice(0,Math.max(0,left));left-=line.length+1;c.textAlign='left';c.fillText(part,640-c.measureText(line).width/2,y);y+=36}
 return done
}
// What the leader is asked to do, and how far along it is. Everyone else is told who is clicking.
function prompt(c:Ctx,s:S,k:number,u:number,t:number,lead:boolean,done:boolean){
 const b=beats[k],pulse=.6+.4*Math.sin(t*6)
 c.textAlign='center'
 if(b.kind===SAY){
  if(!done)return
  c.globalAlpha=lead?pulse:.6;c.font='700 15px '+LABEL;c.fillStyle='#aeb6c8';c.fillText(lead?'Click to go on':'The party leader clicks the story on',640,704);c.globalAlpha=1
  if(lead){c.fillStyle='#ff7a3c';c.beginPath();c.moveTo(740,694);c.lineTo(752,694);c.lineTo(746,702+pulse*3);c.fill()}
  return
 }
 if(b.kind===AUTO||u<18||s.clk>=b.n&&b.kind!==DODGE||(b.kind===DODGE&&s.ok))return
 // A wide plate with a mouse on it, the thing to do, and a mark for each click still wanted.
 const y=618,wd=460,g=c.createLinearGradient(640-wd/2,0,640+wd/2,0);g.addColorStop(0,'#ff7a3c');g.addColorStop(.5,'#aeb6c8');g.addColorStop(1,'#4fe0f5')
 c.fillStyle=g;c.fillRect(640-wd/2-3,y-37,wd+6,74);c.fillStyle='#070912';c.fillRect(640-wd/2,y-34,wd,68)
 const mx=640-wd/2+46
 c.strokeStyle='#f4f0e8';c.lineWidth=3;c.beginPath();c.roundRect(mx-13,y-22,26,44,13);c.stroke();c.beginPath();c.moveTo(mx,y-22);c.lineTo(mx,y-2);c.moveTo(mx-13,y-2);c.lineTo(mx+13,y-2);c.stroke()
 c.fillStyle=lead?'#ff7a3c':'#46536e';c.globalAlpha=lead?pulse:1;c.beginPath();c.roundRect(mx-11,y-20,10,17,[10,0,0,0]);c.fill();c.globalAlpha=1
 c.textAlign='left';c.font='800 14px '+LABEL;c.fillStyle=lead?'#ff7a3c':'#aeb6c8';c.fillText(lead?(b.kind===MASH?'C L I C K   F A S T':'C L I C K'):'T H E   L E A D E R   C L I C K S',mx+34,y-10)
 c.font='900 30px '+DISPLAY;c.fillStyle='#f4f0e8';c.fillText(b.text,mx+34,y+22)
 if(b.kind===MASH){c.fillStyle='#24344e';c.fillRect(640+30,y+6,170,14);c.fillStyle='#ff7a3c';c.fillRect(640+30,y+6,170*s.clk/b.n,14)}
 else if(b.n>1)for(let q=0;q<b.n;q++){c.fillStyle=q<s.clk?'#ff7a3c':'#46536e';c.beginPath();c.moveTo(640+150+q*26,y);c.lineTo(640+160+q*26,y+10);c.lineTo(640+150+q*26,y+20);c.lineTo(640+140+q*26,y+10);c.fill()}
}
// One frame of the scene. lead says whether this screen belongs to the leader of the party; use names the key that passes the scene by when held.
export function film(c:Ctx,s:S,t:number,cast:Cast,lead:boolean,use:string){
 const k=s.scene-1,b=beats[k],u=s.sct,r=k-first(b.shot)
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false
 // A slow push in on every picture, and a cut to black between them.
 let into=0;for(let q=k;q>=0&&beats[q].shot===b.shot;q--)into+=q===k?u:300
 const z=1+Math.min(.05,into/9000)
 c.save();c.translate(640,360);c.scale(z,z);c.translate(-640+Math.sin(t*.3)*4,-360)
 if(b.shot===STREET)street(c,s,r,u,t);else if(b.shot===ROOM)room(c,s,r,u,t);else if(b.shot===DOOR)doorway(c,s,r,u,t,cast);else if(b.shot===DUEL)duel(c,s,r,u,t,cast)
 else if(b.shot===CHASE)chase(c,s,r,u,t,cast);else if(b.shot===RIDGE)ridge(c,s,r,u,t,cast);else if(b.shot===BELL)bell(c,s,r,u,t);else title(c,s,u,t)
 c.restore()
 const edge=c.createRadialGradient(640,360,330,640,360,780);edge.addColorStop(0,'#02030a00');edge.addColorStop(1,'#02030ab0');c.fillStyle=edge;c.fillRect(0,0,1280,720)
 if(!r&&u<24){c.fillStyle='rgba(4,6,16,'+(1-u/24)+')';c.fillRect(0,0,1280,720)}
 // The bars of a film, the line that shows how far through it is, and the words.
 const line=c.createLinearGradient(0,0,1280,0);line.addColorStop(0,'#ff7a3c');line.addColorStop(.5,'#aeb6c8');line.addColorStop(1,'#4fe0f5')
 c.fillStyle='#040610';c.fillRect(0,0,1280,58);c.fillRect(0,662,1280,58)
 c.fillStyle='#1a2238';c.fillRect(0,56,1280,2);c.fillStyle=line;c.fillRect(0,56,1280*(k+Math.min(1,u/200))/beats.length,2)
 c.textAlign='left';c.font='800 14px '+LABEL;c.fillStyle='#aeb6c8';c.fillText('T H E   N I G H T   S H E   W A S   T A K E N',32,36)
 if(lead){
  const part=Math.min(1,s.skip/60);c.textAlign='right';c.font='700 14px '+LABEL;c.fillText((use?'Hold '+use:'Hold Drop')+' to skip',1232,36)
  c.strokeStyle='#46536e';c.lineWidth=3;c.beginPath();c.arc(1250,31,8,0,2*pi);c.stroke();if(part>0){c.strokeStyle='#ff7a3c';c.beginPath();c.arc(1250,31,8,-pi/2,-pi/2+2*pi*part);c.stroke()}
 }
 prompt(c,s,k,u,t,lead,b.kind===SAY?words(c,s,k,u):false)
}
// Where Morrath is as he carries her off, in the measure of the road: he hangs over the path ahead, then goes up it faster and faster.
export const flight=(s:S,u:number,spawn:number[])=>{const go=Math.max(0,(u-.45)/.55);return [spawn[0]+470+Math.pow(go,2.3)*1500,spawn[1]-34-go*go*190,go]}
// Morrath and the princess, drawn on the road. Called with the view already set to the stage.
export function carried(c:Ctx,s:S,u:number,t:number,spawn:number[],cast:Cast){
 const [x,y,go]=flight(s,u,spawn),a=Math.min(1,u*5)*(go>.82?Math.max(0,1-(go-.82)/.18):1)
 // Shadow pours off him as he moves.
 for(let k=0;k<12;k++){const f=(t*.9+k/12)%1;c.globalAlpha=a*(1-f)*.5;c.fillStyle=k%2?'#1a0a2a':'#4a1a6a';c.beginPath();c.arc(x-40-f*(120+go*500)+Math.sin(k*3+t*2)*20,y-150+Math.sin(k*2.1)*110+f*40,16+f*26,0,2*pi);c.fill()}
 c.globalAlpha=a
 glow(c,x,y-150,230,'#ff4a9a30')
 const bob=Math.sin(t*2.2)*8
 cast.king(c,x,y+bob,300,t)
 // She hangs from his claw and fights it.
 c.save();c.translate(x-116,y-18+bob);c.rotate(Math.sin(t*9)*.13-.1-go*.3);hero(c,1,2,1,t,{ground:false,v:3});c.restore()
 c.globalAlpha=1
 // The party sees it: a start, and then they lean after her.
 if(u<.3)for(const p of s.p){const pop=Math.min(1,u*12);c.fillStyle='#04071a';c.fillRect(p.x-7,p.y-112-pop*8,14,30);c.fillStyle='#ffd24a';c.fillRect(p.x-3,p.y-108-pop*8,6,14);c.fillRect(p.x-3,p.y-90-pop*8,6,5)}
}
// The bars, the words and the mission that go over the road while he carries her off.
export function bars(c:Ctx,u:number,skip:string){
 const inn=Math.min(1,u*10,(1-u)*10),h=86*inn
 c.fillStyle='#040610';c.fillRect(0,0,1280,h);c.fillRect(0,720-h,1280,h)
 const edge=c.createLinearGradient(0,0,1280,0);edge.addColorStop(0,'#ff7a3c');edge.addColorStop(.5,'#aeb6c8');edge.addColorStop(1,'#4fe0f5')
 c.fillStyle=edge;c.fillRect(0,h-2,1280,2);c.fillRect(0,720-h,1280,2)
 if(inn<1)return
 const say=u<.24?['Princess Glacier','Help me! Somebody!','#bff3ff']:u<.5?['Morrath','Climb, little lights. I will be waiting at the top.','#ff7ab0']:['','','']
 c.textAlign='center'
 if(say[0]){
  const a=u<.24?Math.min(1,(u-.1)*20,(.24-u)*30):Math.min(1,(u-.24)*20,(.5-u)*30)
  c.globalAlpha=Math.max(0,a);c.font='800 14px '+LABEL;c.fillStyle=say[2];c.fillText(say[0].toUpperCase(),640,720-52);c.font='600 25px '+BODY;c.fillStyle='#f4f0e8';c.fillText(say[1],640,720-22);c.globalAlpha=1
 }else{
  // The mission, stamped across the bottom bar once he is gone up the road.
  const a=Math.min(1,(u-.5)*9),pop=1+Math.max(0,.62-u)*2.4
  c.globalAlpha=a;c.save();c.translate(640,720-40);c.scale(pop,pop)
  c.font='800 14px '+LABEL;c.fillStyle='#ff7a3c';c.fillText('Y O U R   M I S S I O N',0,-14)
  c.font='900 30px '+DISPLAY;c.fillStyle='#f4f0e8';c.fillText('Climb Mount Hollowhorn. Bring Glacier home.',0,18)
  c.restore();c.globalAlpha=1
 }
 c.textAlign='left';c.font='800 14px '+LABEL;c.fillStyle='#aeb6c8';c.fillText('S T A G E   1   ·   T H E   Q U I E T   R O A D',32,50)
 c.textAlign='right';c.font='700 15px '+LABEL;c.fillText(skip,1248,50)
}

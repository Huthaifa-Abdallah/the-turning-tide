import {belfry,W,H,type Obj} from '../maps.ts'
import {active,type State,type Player} from '../sim.ts'
import {c,shine,ring,line,pi,box} from './primitives.ts'

const ink='#040d1b',brass='#c79b5e',ivory='#fff4c9',light=['#ff8036','#49efff']
let cathedral:HTMLImageElement|undefined
export function backdrop(){
 if(!cathedral){cathedral=new Image();cathedral.src='/belfry.png'}
 return cathedral
}
function pen(d:string,fill:string,stroke=ink,width=2){
 const path=new Path2D(d)
 c.fillStyle=fill;c.fill(path)
 if(width){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
}
function oval(x:number,y:number,w:number,h:number,color:string){
 c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fillStyle=color;c.fill()
}

// Painted once into the shared scene cache. Keep the rim on the collision line.
export function ledge({x,y,w}:Obj,contrast:boolean){
 c.save();c.translate(x,y)
 const depth=y>600?96:20
 pen(`M0 0H${w}l-4 12 -8 3 Q${w*.65} ${depth} ${w/2} ${depth+15} Q${w*.3} ${depth} 10 15Z`,ink)
 for(let i=7;i<w-5;i+=9){
  const n=Math.sin(i*27+x)
  c.save();c.translate(i,8);c.scale(n<0?-1:1,.55+Math.abs(n))
  pen('M0 0Q9 12 1 23Q6 15 -3 10Z',ink)
  if(n>.6){
   pen('M0 -8Q-12 -13 -8 -22Q-1 -19 0 -8Q-1 -24 9 -26Q9 -12 0 -8','#174254',ink,1)
   oval(1,-16,1,3,'#6ba5a0')
  }
  c.restore()
 }
 for(let i=0;i<w;i+=32){
  const u=Math.min(w-i,32)
  pen(`M${i} 0h${u}l-3 8 -${u*.56} 3 -${u*.34} -3Z`,'#244354',ink,1.5)
 }
 line(0,0,w,0,contrast?'white':'#b4edda',contrast?5:3)
 line(3,4,w-3,4,'#598e90',1)
 c.translate(w/2,13)
 for(const d of [-1,1]){
  c.save();c.scale(d,1)
  pen('M0 13Q9 1 35 2Q14 4 0 19Z','#234357','#527779',1)
  c.restore()
 }
 pen('M0 -6L6 4 0 16 -6 4Z',ink,brass,1)
 oval(0,4,2,3,brass)
 c.restore()
}

export function atmosphere(t:number){
 for(let i=0;i<56;i++){
  const x=(i*179)%W+Math.sin(t+i)*9,y=H-(i*83+t*(9+i%13))%H
  oval(x,y,1+i%3,1+i%3,'#b9ffff48')
  oval(x-1,y-1,.8,.8,'#fffceab8')
 }
}
function pool(w:number,fire:boolean,t:number){
 const col=light[fire?0:1]
 const g=c.createLinearGradient(0,-3,0,32)
 g.addColorStop(0,col);g.addColorStop(.32,fire?'#da3721':'#087caf');g.addColorStop(1,ink)
 c.beginPath();c.moveTo(0,13)
 for(let i=0;i<=w;i+=3)c.lineTo(i,-2+Math.sin(t*3+i*.1)*1.7+Math.sin(i*.23-t*4))
 c.lineTo(w,13);c.quadraticCurveTo(w*.5,47,0,13);c.fillStyle=g;c.fill()
 c.strokeStyle=fire?ivory:'#c0ffff';c.lineWidth=2;c.stroke()
 for(let i=0;i<10;i++){
  const x=(i+.5)*w/10
  if(i%2===0)shine(x+8,0,41,col+'55')
  oval(x+Math.sin(i+t*2)*4,-(t*21+i*53)%32,1.2,fire?2.5:1.2,col)
 }
}
function symbol(el:number,col:string){
 pen(el?'M0 -14C-2 -7 -11 0 -8 6C-5 14 8 13 9 4Q9 0 0 -14Z':'M-4 12Q-13 7 -8 -5L-5 0Q0 -6 -2 -15Q7 -9 5 -2L9 -5Q14 8 3 12Q6 6 0 2Q-5 7 -4 12Z',col)
}
export function portal(x:number,y:number,el:number,s:State){
 const ready=active(s,belfry.needs),col=light[el]
 c.save();c.translate(x,y)
 pen('M-35 0V-49Q-36 -79 0 -112Q36 -79 35 -49V0Z',ink,ink,9)
 pen('M-31 0V-49Q-32 -79 0 -104Q32 -79 31 -49V0Z',ink,brass)
 shine(0,-42,ready?90:50,col+(ready?'eb':'46'))
 for(const d of [-1,1]){
  c.save();c.scale(d,1)
  pen('M29 0L25 -55Q24 -70 0 -94Q33 -78 36 -44Q43 -72 50 -74Q42 -46 39 -8L46 0Z','#102136',brass,1.4)
  pen('M4 -92Q10 -108 27 -102Q14 -101 4 -92',brass)
  c.restore()
 }
 c.translate(0,-54);symbol(el,col)
 if(!ready){
  ring(0,27,5,ivory,2);pen('M-8 27H8V39H-8Z',brass);oval(0,32,2,3,ink)
 }else ring(0,0,22,ivory,2,s.finish?s.finish/30:1)
 c.restore()
}

export function relic(o:Obj,s:State,t:number){
 const {x,y,k}=o
 c.save();c.translate(x,y)
 if(k==='rain'||k==='ember')pool(o.w,k==='ember',t)
 if(k==='lever'){
  const on=s.flags[o.id],col=on?'#adffdf':brass
  line(0,-72,0,-47,ink,4)
  c.translate(0,-47);c.rotate(on ? .18*Math.sin(t*5):0)
  shine(0,11,58,on?'#93fffec9':'#ffb53599')
  oval(0,27,5,6,ivory)
  pen('M-20 24C-9 14 -20 -4 0 -5C20 -4 9 14 20 24Z',col)
  pen('M-15 18Q0 14 15 18L19 23H-19Z','#6f4730')
  pen('M0 -1L5 7 0 14 -5 7Z',on?'white':ink)
  if(on)ring(0,10,29,col,1.5)
 }
 if(k==='swap'){
  pen('M-27 0Q-8 -10 -20 -30Q0 -8 20 -30Q8 -10 27 0Z',ink,brass)
  c.translate(0,-36+Math.sin(t*2)*3)
  shine(0,0,52,'#fffbe473')
  oval(0,0,18,18,ink)
  c.rotate(t*.8)
  for(const col of light){
   pen('M0 -16A16 16 0 0 1 0 16C-16 16 -6 0 0 0C10 0 11 -16 0 -16',col,ink,1)
   c.rotate(pi)
  }
  ring(0,0,21,ivory,2,s.swap?s.swap/18:1)
 }
 if(k==='seal'&&!s.flags['gem'+x+'_'+y]){
  c.translate(0,Math.sin(t*3)*4);shine(0,0,28,'#ffdd7899')
  pen('M0 -13Q2 -2 9 0Q2 2 0 13Q-2 2 -9 0Q-2 -2 0 -13',ivory,brass,1)
 }
 c.restore()
}

// Two travelling spirits. The head silhouette stays with the player while
// the mantle, trailing sparks and crest take on the current element.
export function spirit(p:Player,i:number,skin:number,t:number,dead:number){
 const walk=p.ground?Math.sin(t*17)*Math.abs(p.dx):0
 const col=light[p.el],sway=Math.sin(t*4+i)*2
 c.save();c.translate(p.x,p.y);c.scale(p.face,1);c.lineJoin='round'
 if(dead)c.globalAlpha=dead/38
 shine(0,-27,52,col+'90')
 for(const d of [-1,1])oval(6*d+d*walk,-6-(p.ground?Math.max(0,d*walk):d*3),4,6,ink)
 c.translate(0,-Math.abs(walk)*.65+(p.ground?sway*.55:0))
 pen(`M-6 -21Q-17 -27 -31 ${-18+sway-p.v}Q-19 -6 -5 -14Z`,col)
 pen('M-8 -27Q-10 -15 -17 -7L-6 -10 -3 -5 4 -10 15 -7Q9 -16 8 -27Z','#101b2e',ink,3)
 pen('M-11 -24Q-8 -16 2 -13L12 -23Z',col)
 c.translate(0,-36);c.rotate(p.v*.016)
 pen(i?'M-16 2C-21 -13 -6 -16 4 -29C3 -18 22 -11 16 3Q14 15 0 14Q-15 15 -16 2Z':'M-16 2Q-22 -8 -14 -21L-10 -13Q-3 -20 -5 -28Q7 -24 8 -13L15 -19Q22 -4 15 5Q11 15 0 14Q-14 14 -16 2Z',col,ink,2.8)
 pen('M-11 1Q-10 -9 2 -5Q18 -10 14 3Q12 11 2 11Q-10 10 -11 1Z',ink)
 for(const d of [-1,1]){
  oval(3+d*6,2,2.2,Math.sin(t*2.8+i)>.99 ? .55:4,ivory)
  if(skin===1)line(3+d*4,-2,3+d*10,-5,col,2)
  if(skin===2)ring(3+d*6,2,5,brass,1)
 }
 pen('M2 -18L5 -12 2 -8 -1 -12Z',ivory,col,1)
 c.restore()
}

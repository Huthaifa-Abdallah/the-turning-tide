import {fill,measure} from '../i18n/canvas.ts'
export let c:CanvasRenderingContext2D
export function setContext(context:CanvasRenderingContext2D){c=context}
export const gold='#ffe298',dark='#071226',teal='#8cffe3'
export const pi=Math.PI
export function box(x:number,y:number,w:number,h:number,color:string){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)
}
export function line(x:number,y:number,u:number,v:number,col:string,width=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
export function ring(x:number,y:number,r:number,col:string,w=2,amount=1){
 c.beginPath();c.arc(x,y,r,-pi/2,2*pi*amount-pi/2);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
export function shine(x:number,y:number,r:number,col:string){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function gem(x:number,y:number,r:number,col:string){
 c.save();c.translate(x,y);c.rotate(pi/4);box(-r,-r,r*2,r*2,col);c.restore()
}
export function text(x:number,y:number,value:string,col=gold,size=16){
 c.font='800 '+size+'px "Outfit Variable",sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=col;fill(c,value,x,y)
}
export function badge(x:number,y:number,label:string,color=gold){
 c.font='800 15px "Outfit Variable",sans-serif'
 const w=Math.max(28,Math.ceil(measure(c,label).width)+16)
 box(x-w/2-1,y-13,w+2,26,color);box(x-w/2,y-12,w,24,dark);text(x,y+1,label,color,15)
}

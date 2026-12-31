// Particles for Story mode: the weather of each stage, and the small things that fly off what happens in play.
// Nothing here touches the rules. There is one budget for all of it, and when it runs short the weather gives way first,
// so a big fight never disappears under its own sparks.
import {SPARKS,type View,type Spark} from './draw.ts'
const R=Math.random
export function add(v:View,p:Spark){
 if(v.sparks.length>=SPARKS){
  if(p.back)return
  const k=v.sparks.findIndex(q=>q.back);v.sparks.splice(k<0?0:k,1)
 }
 v.sparks.push(p)
}
// How much room is left, from 1 on a quiet road down to a third when the screen is busy. Effects scale their numbers by it.
export const room=(v:View)=>Math.max(.34,Math.min(1,1.3-v.sparks.length/SPARKS*1.2))
export function step(v:View,dt:number){
 const f=Math.min(3,dt/16.67)
 for(let k=v.sparks.length-1;k>=0;k--){const p=v.sparks[k];p.x+=p.vx*f;p.y+=p.vy*f;p.vy+=(p.g??.2)*f;if((p.t+=f)>p.life)v.sparks.splice(k,1)}
}
// A handful of particles thrown from a point. dir and wide set the cone, 0 and 6.28 for all round.
export type Spray={n:number,col:string|string[],v?:number,dir?:number,wide?:number,life?:number,r?:number,k?:number,g?:number,back?:boolean,a?:number,up?:number}
export function spray(v:View,x:number,y:number,o:Spray,motion=true){
 const n=Math.ceil(o.n*room(v)*(motion?1:.34)),cols=typeof o.col==='string'?[o.col]:o.col
 for(let j=0;j<n;j++){
  const a=(o.dir??0)+(R()-.5)*(o.wide??6.28),sp=(o.v??4)*(.35+R()*.8)
  add(v,{x:x+(R()-.5)*6,y:y+(R()-.5)*6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(o.up??0),t:0,life:(o.life??28)*(.7+R()*.6),col:cols[j%cols.length],r:(o.r??4)*(.7+R()*.6),k:o.k,g:o.g,back:o.back,a:o.a})
 }
}
// One piece of weather for each stage, born somewhere on or just off the screen.
const sky:((cam:number,cy:number)=>Spark)[]=[
 // The Quiet Road by moonlight: fireflies over the grass, and now and then a pale moth.
 (cam,cy)=>R()<.12?{x:cam+R()*1280,y:cy+250+R()*230,vx:(R()-.5)*.9,vy:(R()-.5)*.3,t:0,life:420+R()*300,col:'#dfe9ff',r:5,k:4,g:0,back:true,a:.8}
  :{x:cam+R()*1280,y:cy+180+R()*440,vx:(R()-.5)*.6,vy:(R()-.5)*.4,t:0,life:170+R()*130,col:'#d8ffb0',r:2.2,k:1,g:0,back:true,a:.75},
 // Lantern Woods: leaves coming down, and now and then a mote of lantern light going up.
 (cam,cy)=>R()<.24?{x:cam+R()*1280,y:cy+300+R()*400,vx:(R()-.5)*.3,vy:-.35-R()*.3,t:0,life:260,col:'#ffd98a',r:2,k:1,g:0,back:true,a:.7}
  :{x:cam+R()*1500,y:cy-12,vx:-.5-R()*.7,vy:.8+R()*.7,t:0,life:540,col:['#8fd08a','#c8e08a','#e0a84a'][Math.floor(R()*3)],r:6,k:3,g:0,back:true,a:.7},
 // The Weeping Mill: thin rain.
 (cam,cy)=>({x:cam+R()*1420,y:cy-20,vx:-2.2,vy:12+R()*2,t:0,life:66,col:'#9fd8e8',r:1.6,k:2,g:0,back:true,a:.3}),
 // Brass Foothills: embers off the old forges.
 (cam,cy)=>({x:cam+R()*1280,y:cy+730,vx:(R()-.5)*.9,vy:-.8-R()*1.1,t:0,life:300+R()*160,col:R()<.5?'#ff9a4a':'#ffd24a',r:2,k:1,g:-.003,back:true,a:.7}),
 // The Broken Bridge: wind through the gorge.
 (cam,cy)=>({x:cam-30,y:cy+R()*720,vx:9+R()*4,vy:(R()-.5)*.5,t:0,life:150,col:'#c8d4ff',r:1.5,k:2,g:0,back:true,a:.2}),
 // The Deep Cave: dust in the lamplight and water off the roof.
 (cam,cy)=>R()<.2?{x:cam+R()*1280,y:cy+R()*300,vx:0,vy:6+R()*2,t:0,life:90,col:'#9fd0ff',r:1.6,k:2,g:.05,back:true,a:.4}
  :{x:cam+R()*1280,y:cy+120+R()*520,vx:(R()-.5)*.4,vy:(R()-.5)*.3,t:0,life:220+R()*120,col:'#d8b890',r:1.8,k:1,g:0,back:true,a:.42},
 // The Long Run: ash blown ahead of the Tide.
 (cam,cy)=>({x:cam-20+R()*500,y:cy+R()*720,vx:3+R()*3.4,vy:-.5+R()*.6,t:0,life:210,col:R()<.5?'#8a6cff':'#3a2a6a',r:3.4,k:0,g:0,back:true,a:.5}),
 // The Crown: snow.
 (cam,cy)=>({x:cam+R()*1500,y:cy-12,vx:-.7-R()*.9,vy:1.1+R()*.9,t:0,life:640,col:'#ffffff',r:3.2,k:3,g:0,back:true,a:.8})]
const rate=[5,8,22,8,7,6,12,15]
let owed=0
// calm runs from 1 on an empty road down towards 0 in a crowd, so the weather thins out when there is a fight to read.
export function weather(v:View,lv:number,cam:number,cy:number,dt:number,calm:number){
 if(v.sparks.length>SPARKS*.62)return
 owed+=rate[lv]*calm*Math.min(dt,100)/1000
 for(;owed>=1;owed--)add(v,sky[lv](cam,cy))
}

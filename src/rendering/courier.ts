import {c,gold,dark,box,line,ring,shine,gem} from './primitives.ts'
import {colors,type Player} from '../sim.ts'

export function courier(p:Player,i:number,t:number,dir:number,dead:number,skin:number){
 const main=colors[p.el],shade=(p.el?['#067295','#4155ac','#318890']:['#c44323','#9a3046','#e1731a'])[skin],cloth=['#81233c','#1f795c','#842fc7'][skin]
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(dir,1)
 if(dead)c.globalAlpha=dead/36
 shine(0,-28,44,main+'50')
 box(-14,-3,28,4,'#02071894')
 const stride=p.dx?Math.sin(t*21)*5:0
 box(-10+stride,-9,8,9,dark);box(3-stride,-9,8,9,dark)
 c.translate(0,Math.round(p.ground?Math.sin(t*4)*1.5:0))
 box(-12,-25,24,19,shade);box(-14,-15,28,8,shade);box(-13,-10,26,2,gold)
 box(-17,-42,32,18,shade);box(-13,-47,24,26,shade);box(-10,-49,16,3,main)
 box(-8,-40,25,15,'#ffdfa9');box(-5,-42,18,19,'#fff1ca')
 // Faces remain tied to the courier, even when players trade elements.
 const blink=(Math.floor(t*8)+i*7)%33===32
 for(const x of [-4,9]){
  if(blink||(!i&&skin===0&&x===9))box(x-1,-34,6,2,dark)
  else if(!i&&skin===2){box(x-1,-35,6,2,dark);box(x,-37,4,2,dark)}
  else{box(x,-37,5,8,dark);box(x+1,-37,2,2,'#ffffff')}
 }
 if(i&&skin===0){box(-7,-30,4,2,'#ff9284');box(12,-30,4,2,'#ff9284')}
 if(skin===1&&!i){line(-6,-40,1,-37,dark,3);line(9,-37,15,-40,dark,3)}
 if(skin===1&&i){ring(-2,-34,6,'#3b1d2b',3);ring(-2,-34,5,gold,2);line(-7,-36,-14,-42,gold,2)}
 box(4,-29,skin===2&&!i?6:3,2,'#8d4348')
 box(-15,-25,29,6,cloth);box(-20,-23,9,6,cloth)
 box(-30,-23+Math.sin(t*9)*3,13,5,cloth)
 box(-14,-19,8,10,'#6e4016');box(-13,-17,6,6,'#fff294')
 if(p.dash)for(let k=0;k<6;k++)box(-22-k*8,-11-k*4,21,2,main)
 if(p.ward){ring(0,-25,37,'#f2efff',3);ring(0,-25,41,'#bea6ff',2,p.ward/49)}
 if(i&&skin===1){
  box(-17,-52,29,10,'#50408e');box(-20,-46,39,5,gold);gem(-5,-49,4,main)
 }else if(!i&&skin===2){
  box(-19,-46,39,6,gold);box(-13,-52,25,7,shade);box(-10,-58,17,6,main);gem(-7,-60,5,gold)
 }else if(skin===1){
  for(const k of [-1,1]){box(k*15-4,-50,8,16,gold);box(k*19-3,-56,6,12,main)}
  box(-16,-44,32,4,gold);gem(0,-46,6,main)
 }else if(skin===2){
  box(-19,-43,38,5,shade);box(-13,-50,25,8,shade);box(-6,-57,12,9,main)
  for(let k=-1;k<2;k++)gem(k*9,-44,4,gold)
 }else if(!i){for(const x of [-12,9]){gem(x,-48,7,main);gem(x,-49,3,'#fffee6')}}
 else{gem(-2,-54,6,main);gem(-2,-54,3,'#f6ffff')}
 c.restore()
}

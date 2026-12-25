import {c} from './primitives.ts'
import {hero} from '../heroes.ts'
import {type Player} from '../sim.ts'

export function courier(p:Player,i:number,t:number,dir:number,dead:number,skin:number){
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(dir,1)
 if(dead)c.globalAlpha=dead/36
 // Faces and costumes stay with the courier, even when players trade elements.
 hero(c,i,skin,p.el,t,p)
 c.restore()
}

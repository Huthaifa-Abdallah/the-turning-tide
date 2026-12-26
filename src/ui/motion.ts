import {animate} from 'motion/mini'

// Menu and dialog motion. Callers skip these when ambient motion is off.
// The mini build of Motion runs on the browser's own animation engine and is a tenth of the full library's size.
// Inline styles are cleared when an animation ends so hover and focus transforms keep working.
const tidy=(list:HTMLElement[])=>()=>{for(const e of list){e.style.opacity='';e.style.transform=''}}
const shown=(items:Element[])=>items.filter((e):e is HTMLElement=>e instanceof HTMLElement&&!e.hidden)

// Items rise into place one after another.
export function enter(items:Element[],gap=.035){
 const list=shown(items)
 list.forEach((e,k)=>void animate(e,{opacity:[0,1],transform:['translateY(12px)','translateY(0)']},{duration:.32,delay:k*gap,ease:[.2,.8,.2,1]}).then(tidy([e])))
}
// A page arrives from the side it was turned from.
export function turnIn(el:HTMLElement,dir:number){
 void animate(el,{opacity:[.2,1],transform:['translateX('+dir*34+'px)','translateX(0)']},{duration:.3,ease:[.2,.8,.2,1]}).then(tidy([el]))
}
// A result lands with a small overshoot.
export function pop(el:HTMLElement){
 void animate(el,{transform:['scale(.5)','scale(1.14)','scale(1)'],opacity:[0,1,1]},{duration:.55,ease:'easeOut'}).then(tidy([el]))
}

// Confetti from both lower corners, drawn on a canvas inside the open dialog so it shows above the backdrop.
// The library loads on the first win. No worker: the server's content security policy only allows the site's own scripts.
export async function burst(host:HTMLElement,colors:string[],grand:boolean){
 const {default:confetti}=await import('canvas-confetti')
 const canvas=document.createElement('canvas')
 canvas.className='confetti';canvas.setAttribute('aria-hidden','true');host.append(canvas)
 const fire=confetti.create(canvas,{resize:true,useWorker:false})
 const shot=(x:number,angle:number,count:number)=>fire({particleCount:count,angle,spread:62,startVelocity:grand?58:46,origin:{x,y:.92},colors,scalar:.9,ticks:190,disableForReducedMotion:true})
 void shot(.08,62,grand?90:55);void shot(.92,118,grand?90:55)
 if(grand)setTimeout(()=>void fire({particleCount:70,spread:110,startVelocity:38,origin:{x:.5,y:.3},colors,scalar:1.05,ticks:210,disableForReducedMotion:true}),320)
 setTimeout(()=>canvas.remove(),5200)
}

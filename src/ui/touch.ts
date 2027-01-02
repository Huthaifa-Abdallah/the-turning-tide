import {LEFT,RIGHT,JUMP} from '../sim.ts'
import {touch,other,aim,stick,release,type Hand} from '../input.ts'

// On-screen controls for phones and tablets. They only set bits in the two hands of input.ts, so the game reads them
// exactly like keys or a controller. One player gets a stick under the left thumb and buttons under the right one.
// Two players on one screen get half of it each, with arrow buttons instead of the stick.
// Listed by importance: the first button is the largest and sits in the corner, where the thumb rests.
export type Key={bit:number,label:string,icon:keyof typeof paths}
export type Kit={
 color:string,keys:Key[],
 swap?:()=>void, // Shows a button that changes courier.
 aim?:number, // The bit held while the right thumb is on the aiming stick.
 up?:number,down?:number, // Bits for the stick pushed up or down.
 cast?:number, // A button that can be dragged to aim. It acts when it is let go.
}
const paths={
 jump:'M5 13l7-8 7 8M12 5v15',dash:'M4 5l7 7-7 7M12 5l7 7-7 7',use:'M8 12V5a1.6 1.6 0 0 1 3.2 0v5V3.6a1.6 1.6 0 0 1 3.2 0V10V6a1.6 1.6 0 0 1 3.2 0v8c0 4-2 7-6 7-3.6 0-5-2-7.4-6.2-1-2 1-3 2.4-1.2Z',
 attack:'M20 4l-9.5 9.5M20 4h-4L8 12l4 4 8-8ZM7 13l4 4M9 15l-5 5',fire:'M12 2v5M12 17v5M2 12h5M17 12h5M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 ward:'M12 3l8 3v6c0 5-4 8-8 9.5C8 20 4 17 4 12V6Z',drop:'M5 11l7 8 7-8M12 19V4',swap:'M4 8h14l-4-4M20 16H6l4 4',star:'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.6 3.2 1.4-6.3L3 9.6 9.4 9Z',
 take:'M12 3v10M8 9l4 4 4-4M4 14v6h16v-6',reload:'M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5',toss:'M4 19C6 9 12 6 20 8M15 3l5 5-5 5',
 left:'M15 4l-8 8 8 8',right:'M9 4l8 8-8 8',
}
const $=(id:string)=>document.getElementById(id)!
const press=(h:Hand,bit:number,down:boolean)=>{if(down){h.mask|=bit;h.tap|=bit}else h.mask&=~bit}
const svg=(d:string)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const button=(k:Key,slot:string)=>'<button tabindex="-1" class="thumb '+slot+'" data-bit="'+k.bit+'" aria-label="'+k.label+'">'+svg(paths[k.icon])+'<b>'+k.label+'</b></button>'
const ring=(id:string)=>'<div id="'+id+'" class="zone"><i class="ring"><i class="knob"></i></i></div>'

// What to do again when the game let go of everything while a thumb stayed down, as between two rounds.
let grips:(()=>void)[]=[]
export const grip=()=>grips.forEach(f=>f())

// A stick that appears under the finger. Its base follows a thumb that goes too far, so turning round never needs a long way back.
// hold: a touch on the resting ring steers at once from the middle of that ring.
function wand(zone:HTMLElement,hold:boolean,moved:(x:number,y:number)=>void,done:()=>void){
 const base=zone.querySelector<HTMLElement>('.ring')!,knob=zone.querySelector<HTMLElement>('.knob')!
 let id=-1,cx=0,cy=0,size=1,x=0,y=0
 const end=(e:PointerEvent)=>{
  if(e.pointerId!==id)return
  id=-1;zone.classList.remove('live');base.style.translate=knob.style.translate='';done()
 }
 const to=(e:PointerEvent)=>{
  const dx=e.clientX-cx,dy=e.clientY-cy,far=Math.hypot(dx,dy)
  if(far>size){cx+=dx*(1-size/far);cy+=dy*(1-size/far);place()}
  x=(e.clientX-cx)/size;y=(e.clientY-cy)/size
  knob.style.translate=x*size+'px '+y*size+'px';moved(x,y)
 }
 let hx=0,hy=0
 const place=()=>{base.style.translate=cx-hx+'px '+(cy-hy)+'px'}
 zone.onpointerdown=e=>{
  if(id>=0)return
  e.preventDefault();id=e.pointerId
  try{zone.setPointerCapture(id)}catch{}
  const box=base.getBoundingClientRect()
  size=box.width*.4;hx=box.x+box.width/2;hy=box.y+box.height/2
  const near=hold&&Math.hypot(e.clientX-hx,e.clientY-hy)<box.width*.62
  cx=near?hx:e.clientX;cy=near?hy:e.clientY
  zone.classList.add('live');place();to(e)
 }
 zone.onpointermove=e=>{if(e.pointerId===id)to(e)}
 zone.onpointerup=zone.onpointercancel=zone.onlostpointercapture=end
 grips.push(()=>{if(id>=0)moved(x,y)})
}
// A small push does nothing. Up and down need a clear push, so walking never jumps by accident.
export function steer(kit:Pick<Kit,'up'|'down'>,x:number,y:number){
 const [sx]=stick(x,0,.24)
 return (sx<0?LEFT:sx>0?RIGHT:0)|(y<-.6&&-y>Math.abs(x)*.7?kit.up||0:0)|(y>.66&&y>Math.abs(x)*1.2?kit.down||0:0)
}
function wire(root:HTMLElement,h:Hand,kit:Kit){
 root.querySelectorAll<HTMLButtonElement>('[data-bit]').forEach(b=>{
  const bit=Number(b.dataset.bit)
  let id=-1,x0=0,y0=0
  const up=(e:PointerEvent)=>{
   if(e.pointerId!==id)return
   id=-1
   if(bit===kit.cast){
    if(aim.drag&&e.type==='pointerup'){aim.cast=aim.drag;h.tap|=bit}
    aim.drag=null
   }
   press(h,bit,false);b.classList.remove('down','aiming')
  }
  b.onpointerdown=e=>{
   e.preventDefault()
   if(id>=0)return
   id=e.pointerId;x0=e.clientX;y0=e.clientY
   try{b.setPointerCapture(id)}catch{}
   b.classList.add('down')
   if(bit!==kit.cast)press(h,bit,true)
   else aim.drag=[0,0]
  }
  if(bit===kit.cast)b.onpointermove=e=>{
   if(e.pointerId!==id)return
   const x=(e.clientX-x0)/b.offsetWidth,y=(e.clientY-y0)/b.offsetWidth,far=Math.hypot(x,y)
   aim.drag=far<.3?[0,0]:far>1?[x/far,y/far]:[x,y]
   b.classList.toggle('aiming',far>=.3)
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=up
  b.oncontextmenu=e=>e.preventDefault()
 })
}
let shown=''
export function hideTouch(){
 if(!shown)return
 shown='';release();grips=[];$('touch').hidden=true;$('touch').innerHTML=''
 document.body.classList.remove('thumbs','two')
}
export function showTouch(kits:Kit[]){
 const root=$('touch'),now=JSON.stringify(kits.map(k=>[k.keys,!!k.swap,k.aim,k.cast]))
 root.style.setProperty('--first',kits[0].color);root.style.setProperty('--second',kits[1]?.color||kits[0].color)
 // The same buttons stay as they are, so a thumb that is down keeps its hold when only the courier changes.
 if(now===shown)return
 release();grips=[];measured=0;shown=now;root.hidden=false
 document.body.classList.add('thumbs');document.body.classList.toggle('two',kits.length>1)
 // A finger that starts at the edge of an iPhone would otherwise turn the page back, and a second tap would zoom.
 root.ontouchstart=e=>{if(e.cancelable)e.preventDefault()}
 root.className=kits.length>1?'shared':kits[0].aim?'aimed':''
 const arrows=[{bit:LEFT,label:'Move left',icon:'left'},{bit:RIGHT,label:'Move right',icon:'right'}] as Key[]
 root.innerHTML=kits.length>1
  ?kits.map((kit,i)=>'<div class="side s'+i+'">'+(i?[...arrows].reverse():arrows).map((a,n)=>button(a,'a'+n)).join('')+kit.keys.map((k,n)=>button(k,'k'+n)).join('')+'</div>').join('')
  :ring('stick')+(kits[0].aim?ring('aim'):'')+'<div class="side" id="thumbs">'+kits[0].keys.map((k,n)=>button(k,'k'+n)).join('')+(kits[0].swap?'<button tabindex="-1" class="thumb swap" id="swapper" aria-label="Switch">'+svg(paths.swap)+'<b>Switch</b></button>':'')+'</div>'
 root.querySelectorAll<HTMLElement>('.side').forEach((side,i)=>wire(side,i?other:touch,kits[i]))
 const kit=kits[0],swapper=document.getElementById('swapper')
 if(swapper)swapper.onpointerdown=e=>{e.preventDefault();kit.swap!()}
 if(kits.length>1)return
 const steering=LEFT|RIGHT|(kit.up||0)|(kit.down||0)
 let was=0
 const put=(bits:number)=>{
  // The stick and the jump button may both hold the jump, so the stick only lets go of what it pressed itself.
  for(let b=1;b<=steering;b<<=1)if(bits&b){if(!(touch.mask&b))press(touch,b,true)}else if(was&b)press(touch,b,false)
  was=bits
 }
 wand($('stick'),true,(x,y)=>put(steer(kit,x,y)),()=>put(0))
 if(kit.aim)wand($('aim'),false,(x,y)=>{
  aim.x=x;aim.y=y
  if(!aim.on)press(touch,kit.aim!,true)
  aim.on=true
 },()=>{press(touch,kit.aim!,false);aim.on=false})
}
// Buttons that only matter now and then stay out of the way until they do.
export function offer(bit:number,on:boolean,label='',i=0){
 const b=document.querySelectorAll('#touch .side')[i]?.querySelector<HTMLElement>('[data-bit="'+bit+'"]')
 if(!b)return
 if(b.classList.contains('off')===on)b.classList.toggle('off',!on)
 if(label&&b.dataset.what!==label){b.dataset.what=label;b.ariaLabel=label;b.querySelector('b')!.textContent=label}
}
// Where characters stand, in page pixels. The buttons on top of one of them turn pale.
let covers:DOMRect[][]=[],measured=0
export function peek(canvas:HTMLElement,at:number[][]){
 if(!shown)return
 const now=performance.now(),root=$('touch')
 if(now-measured>600){
  measured=now
  const boxes=(s:string)=>[...root.querySelectorAll(s)].map(e=>e.getBoundingClientRect()).filter(b=>b.width)
  covers=[boxes('.s0 .thumb,#stick .ring'),boxes('.side:not(.s0) .thumb,#aim .ring'),[canvas.getBoundingClientRect()]]
 }
 const [stage]=covers[2],pad=10
 const hidden=(list:DOMRect[])=>at.some(([x,y])=>{
  const px=stage.x+x*stage.width/1280,py=stage.y+y*stage.height/720
  return list.some(b=>px>b.left-pad&&px<b.right+pad&&py>b.top-pad&&py<b.bottom+pad)
 })
 root.classList.toggle('see-l',hidden(covers[0]));root.classList.toggle('see-r',hidden(covers[1]))
}
export const thumb=(bit:number,i=0)=>document.querySelectorAll('#touch .side')[i]?.querySelector<HTMLElement>('[data-bit="'+bit+'"]')||null

import {create} from 'nipplejs'
import {LEFT,RIGHT,JUMP,USE,DASH,WARD,DROP} from '../sim.ts'
import {touch,stick,SKILL} from '../input.ts'

// On-screen controls for phones and tablets: a floating stick under the left thumb and action buttons under the right.
// They only set bits in touch.mask, so the game reads them exactly like keys or a controller.
// skill is the label of the ability button, which only shows when a kit asks for it (Story mode).
export type Kit={use:string,dash:boolean,ward:boolean,drop:boolean,swap:boolean,color:string,skill?:string}
const $=(id:string)=>document.getElementById(id)!
let joystick:ReturnType<typeof create>|null=null
const set=(bit:number,down:boolean)=>{touch.mask=down?touch.mask|bit:touch.mask&~bit}

export function hideTouch(){
 joystick?.destroy();joystick=null
 touch.mask=0;$('touch').hidden=true
}
export function showTouch(kit:Kit,onSwap:()=>void){
 const root=$('touch'),key=(bit:number,label:string,cls='')=>'<button tabindex="-1" class="thumb '+cls+'" data-bit="'+bit+'">'+label+'</button>'
 touch.mask=0;root.hidden=false;root.style.setProperty('--element',kit.color)
 // Listed by importance: the row fills from the lower right corner, where the thumb rests.
 $('thumbs').innerHTML=key(JUMP,'Jump','jump')+key(USE,kit.use)+(kit.dash?key(DASH,'Dash'):'')+(kit.ward?key(WARD,'Ward'):'')+(kit.drop?key(DROP,'Drop'):'')+(kit.skill?key(SKILL,kit.skill,'skill'):'')+(kit.swap?'<button tabindex="-1" class="thumb swap" id="swapper">Switch</button>':'')
 root.querySelectorAll<HTMLButtonElement>('[data-bit]').forEach(b=>{
  const bit=Number(b.dataset.bit),up=()=>{set(bit,false);b.classList.remove('down')}
  b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{};set(bit,true);b.classList.add('down')}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=up
  b.oncontextmenu=e=>e.preventDefault()
 })
 const swapper=document.getElementById('swapper')
 if(swapper)swapper.onpointerdown=e=>{e.preventDefault();onSwap()}
 if(joystick)return
 joystick=create({zone:$('stick'),mode:'dynamic',lockX:true,size:112,color:{front:kit.color,back:'#ffffff'},restOpacity:.6,fadeTime:120})
 joystick.on('move',e=>{
  const [x]=stick(e.data.vector.x,0,.3)
  set(LEFT,x<0);set(RIGHT,x>0)
 })
 joystick.on('end',()=>{set(LEFT,false);set(RIGHT,false)})
}

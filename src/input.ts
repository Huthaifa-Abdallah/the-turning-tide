import {LEFT,RIGHT,JUMP,USE,DASH,WARD,DROP} from './sim.ts'

// Keyboard, mouse, controller and touch all end as the same action bits the simulation reads.
// SKILL is each champion's own ability. Only Story mode reads it: classic play strips the bit.
export const SKILL=128
export const held=new Set<string>(),taps=new Set<string>()
// What the thumbs hold on the screen, for the first and the second player. tap keeps a press that was let go again before
// the game read it. aim is the second stick of the arena. drag is where an ability button is being pulled to, and cast
// where it was let go: [0,0] leaves the aiming to the game.
export type Hand={mask:number,tap:number}
export const touch:Hand={mask:0,tap:0},other:Hand={mask:0,tap:0}
type Pull=[number,number]|null
export const aim={on:false,x:0,y:0,drag:null as Pull,cast:null as Pull}
export const fingers=(i=0)=>{const h=i?other:touch;return h.mask|h.tap}
// After a step has read the controls: a short press counts once.
export function spent(){taps.clear();touch.tap=other.tap=0;aim.cast=null}
export function release(){held.clear();spent();touch.mask=other.mask=0;aim.on=false;aim.drag=null}

// Bindings are data: for each player and each action, one or two codes. A code is a physical key (KeyboardEvent.code,
// so other layouts keep the same positions) or a mouse button, Mouse0 to Mouse4. Action n sets bit 1<<n.
export const actions=['left','right','jump','attack','roll','spell','act','ability'] as const
export type Action=typeof actions[number]
export type Bindings=Record<Action,string[]>[]
export const actionNames:Record<Action,string>={left:'Move left',right:'Move right',jump:'Jump',attack:'Attack',roll:'Roll',spell:'Spell',act:'Trade / use',ability:'Ability'}
export const defaults:Bindings=[
 {left:['KeyA'],right:['KeyD'],jump:['KeyW','Space'],attack:['KeyE'],roll:['KeyF'],spell:['KeyG'],act:['KeyS'],ability:['KeyQ']},
 {left:['ArrowLeft'],right:['ArrowRight'],jump:['ArrowUp'],attack:['ArrowDown'],roll:['KeyK'],spell:['KeyL'],act:['ShiftRight'],ability:['KeyJ']}
]
const copy=(b:Bindings):Bindings=>b.map(p=>Object.fromEntries(actions.map(a=>[a,[...p[a]]])) as Record<Action,string[]>)
// The bindings in use. Always this same array, changed in place, so every importer sees a rebind.
export const bindings:Bindings=copy(defaults)
export function mask(i:number){
 const b=bindings[i?1:0]
 return actions.reduce((m,a,j)=>m|(b[a].some(k=>held.has(k)||taps.has(k))?1<<j:0),0)
}
// Not bindable: keys the game keeps (leave, help, switch courier), keys the browser or system keeps, lock keys,
// and the two keys that clear a binding in the Controls screen.
const kept=/^(Escape|KeyH|Tab|F\d+|Backspace|Delete|(Control|Alt|Meta|OS)(Left|Right)|ContextMenu|(Caps|Num|Scroll)Lock|PrintScreen|Pause|Unidentified)$/
export const bindable=(code:unknown):code is string=>typeof code==='string'&&/^(Mouse[0-4]|(?!Mouse)[A-Z][A-Za-z0-9]{1,23})$/.test(code)&&!kept.test(code)
// Where a code is bound. A code is never on two actions, whichever player they belong to.
export type Spot={player:number,action:Action,slot:number}
export function owner(code:string):Spot|null{
 for(const [player,b] of bindings.entries())for(const action of actions){
  const slot=b[action].indexOf(code)
  if(slot>=0)return {player,action,slot}
 }
 return null
}
// What a rebind did. from is the code the slot held before. moved names the other action that used the new code and
// the code it holds now: the one swapped to it, or '' when it gave the code up and kept its other one.
// When ok is false nothing changed: the code cannot be bound, the action would be left with no binding, or the action
// in moved has no other binding and there was nothing to swap to it.
export type Change={ok:boolean,from:string,moved?:{player:number,action:Action,code:string}}
// Puts code in slot 0 or 1 of one action. An empty code clears the slot, but never an action's last binding.
export function rebind(player:number,action:Action,slot:number,code:string):Change{
 const list=bindings[player]?.[action]
 if(!list)return {ok:false,from:''}
 const at=Math.max(0,Math.min(slot|0,list.length,1)),from=list[at]||''
 if(!code){
  if(!from||list.length<2)return {ok:false,from}
  list.splice(at,1);return {ok:true,from}
 }
 if(!bindable(code))return {ok:false,from}
 const other=owner(code)
 if(!other){list[at]=code;return {ok:true,from}}
 const theirs=bindings[other.player][other.action]
 if(theirs===list){
  // The action's own two slots trade places.
  if(from&&from!==code){list[other.slot]=from;list[at]=code}
  return {ok:true,from}
 }
 const moved={player:other.player,action:other.action,code:from}
 if(from)theirs[other.slot]=from
 else if(theirs.length<2)return {ok:false,from,moved:{...moved,code}}
 else theirs.splice(other.slot,1)
 list[at]=code
 return {ok:true,from,moved}
}
export function resetBindings(){bindings.splice(0,bindings.length,...copy(defaults))}
// Saved as one versioned value: {v:1,p:[player 1,player 2]}. Anything unreadable, incomplete, unbindable or doubled
// is ignored whole and the bindings stay as they are.
export const stored=()=>JSON.stringify({v:1,p:bindings})
export function restore(text:string|null|undefined){
 try{
  const data=JSON.parse(text||'null'),seen=new Set<string>()
  if(data?.v!==1||!Array.isArray(data.p)||data.p.length!==2)return false
  for(const p of data.p)for(const a of actions){
   const list=p?.[a]
   if(!Array.isArray(list)||list.length<1||list.length>2)return false
   for(const code of list){
    if(!bindable(code)||seen.has(code))return false
    seen.add(code)
   }
  }
  bindings.splice(0,bindings.length,...copy(data.p))
  return true
 }catch{return false}
}
// Short names for keys and buttons. Letters and signs follow the player's keyboard layout when the page has learnt it.
const plain:Record<string,string>={Space:'Space',Enter:'Enter',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ArrowLeft:'\u2190',ArrowRight:'\u2192',ArrowUp:'\u2191',ArrowDown:'\u2193',
 Mouse0:'Left mouse',Mouse1:'Middle mouse',Mouse2:'Right mouse',Mouse3:'Mouse 4',Mouse4:'Mouse 5',
 Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',
 NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .',NumpadEnter:'Num Enter'}
const layout=new Map<string,string>()
export function setLayout(keys:Iterable<[string,string]>){layout.clear();for(const [code,key] of keys)layout.set(code,key)}
export function label(code:string){
 const printed=layout.get(code)?.trim().toUpperCase()
 if(printed?.length===1)return printed
 return plain[code]??code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ').replace(/([a-z])([A-Z])/g,'$1 $2')
}
// The name of the first key or button of the action behind one bit, for hints such as "press S".
export const keyFor=(player:number,bit:number)=>label(bindings[player?1:0][actions[bit>0&&!(bit&bit-1)?31-Math.clz32(bit):-1]]?.[0]||'')

// Radial deadzone: nothing inside it, then a ramp from zero at its edge so small pushes stay small.
export function stick(x:number,y:number,dead=.25):[number,number]{
 const size=Math.hypot(x,y)
 if(!(size>dead))return [0,0]
 const scaled=Math.min((size-dead)/(1-dead),1)
 return [x/size*scaled,y/size*scaled]
}
// Buttons by position on the standard layout: 0 south, 1 east, 2 west, 3 north, 4 and 5 shoulders,
// 6 and 7 the triggers, 8 back, 9 start, 12 to 15 the d-pad. The right shoulder or left trigger is the ability.
export type PadLike={buttons:readonly{pressed:boolean}[],axes:readonly number[]}
const on=(p:PadLike,n:number)=>!!p.buttons[n]?.pressed
export function padMask(p:PadLike){
 const [x]=stick(p.axes[0]||0,p.axes[1]||0)
 return (x<-.3||on(p,14)?LEFT:0)|(x>.3||on(p,15)?RIGHT:0)|(on(p,0)||on(p,12)?JUMP:0)|(on(p,2)||on(p,7)?USE:0)|(on(p,1)?DASH:0)|(on(p,3)?WARD:0)|(on(p,4)||on(p,13)?DROP:0)|(on(p,5)||on(p,6)?SKILL:0)
}
export type Family='x'|'p'
export const family=(id:string):Family=>/054c|playstation|dualsense|dualshock|^wireless controller/i.test(id)?'p':'x'

export type Device='keys'|'pad'|'touch'
// What each courier's player last used. In single player and online both entries follow the one player.
export const using:Device[]=['keys','keys']
export const families:Family[]=['x','x']
let shared=true,notify=()=>{}
export function watch(changed:()=>void){notify=changed}
export function share(one:boolean){shared=one}
export function used(i:number,d:Device,f?:Family){
 let dirty=false
 for(const k of shared?[0,1]:[i]){
  if(using[k]!==d||(f&&families[k]!==f)){using[k]=d;if(f)families[k]=f;dirty=true}
 }
 if(dirty)notify()
}
export const pads=()=>typeof navigator==='undefined'||!navigator.getGamepads?[]:[...navigator.getGamepads()].filter((p):p is Gamepad=>!!p&&p.connected)
// Controller bits for one courier. The first pad drives Fire and the second Water, unless one player has both couriers.
export function padBits(i:number){
 let bits=0
 pads().forEach((p,k)=>{
  if(!shared&&k!==i)return
  const m=padMask(p)
  if(m&&(shared||k<2))used(shared?0:k,'pad',family(p.id))
  bits|=m
 })
 return bits
}

// Presses that act once: menu moves, confirm, cancel, pause, restart and the single-player switch.
// A held direction repeats after a pause so a list can be walked without tapping.
export type Press='up'|'down'|'left'|'right'|'ok'|'cancel'|'start'|'back'|'switch'
const before=new Map<number,Map<Press,number>>()
export function presses(now:number){
 const out:Press[]=[]
 pads().forEach((p,k)=>{
  const [x,y]=stick(p.axes[0]||0,p.axes[1]||0,.4)
  const now_:Record<Press,boolean>={up:y<-.5||on(p,12),down:y>.5||on(p,13),left:x<-.5||on(p,14),right:x>.5||on(p,15),ok:on(p,0),cancel:on(p,1),start:on(p,9),back:on(p,8),switch:on(p,5)}
  const was=before.get(p.index)??new Map<Press,number>()
  before.set(p.index,was)
  for(const key of Object.keys(now_) as Press[]){
   if(!now_[key]){was.delete(key);continue}
   const since=was.get(key)
   if(since===undefined){was.set(key,now+400);out.push(key);if(shared||k<2)used(shared?0:k,'pad',family(p.id))}
   else if(now>=since&&(key==='up'||key==='down'||key==='left'||key==='right')){was.set(key,now+140);out.push(key)}
  }
 })
 return out
}

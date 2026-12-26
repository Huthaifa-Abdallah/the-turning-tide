import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stick,padMask,family,padBits,presses,mask,held,taps,release,SKILL,bindings,defaults,rebind,resetBindings,restore,stored,owner,bindable,label,keyFor} from '../src/input.ts'
import {LEFT,RIGHT,JUMP,USE,DASH,WARD,DROP} from '../src/sim.ts'

const pad=(buttons:number[]=[],axes=[0,0,0,0])=>({axes,buttons:Array.from({length:17},(_,k)=>({pressed:buttons.includes(k)}))})

test('Stick deadzone is radial, starts from zero at its edge and caps at one',()=>{
 assert.deepEqual(stick(.2,.1),[0,0])
 assert.deepEqual(stick(.25,0),[0,0])
 const [edge]=stick(.26,0)
 assert.ok(edge>0&&edge<.02)
 assert.deepEqual(stick(1,0),[1,0])
 // A full diagonal keeps its direction and does not exceed full strength.
 const [x,y]=stick(1,1)
 assert.ok(Math.abs(Math.hypot(x,y)-1)<1e-9&&Math.abs(x-y)<1e-9)
 assert.deepEqual(stick(Number.NaN,0),[0,0])
})

test('Controller buttons map to the same action bits as the keyboard',()=>{
 assert.equal(padMask(pad()),0)
 assert.equal(padMask(pad([],[.1,0,0,0])),0)
 assert.equal(padMask(pad([],[-1,0,0,0])),LEFT)
 assert.equal(padMask(pad([],[.9,0,0,0])),RIGHT)
 assert.equal(padMask(pad([14])),LEFT)
 assert.equal(padMask(pad([15,0])),RIGHT|JUMP)
 assert.equal(padMask(pad([12])),JUMP)
 for(const use of [2,7])assert.equal(padMask(pad([use])),USE)
 assert.equal(padMask(pad([1,3,4])),DASH|WARD|DROP)
 // D-pad down drops through a ledge, as the shoulder does.
 assert.equal(padMask(pad([13])),DROP)
 // Pause and restart are menu presses, never movement.
 assert.equal(padMask(pad([8,9])),0)
 // The right shoulder or the left trigger is the champion's ability. Classic play masks that bit off.
 for(const skill of [5,6])assert.equal(padMask(pad([skill])),SKILL)
 assert.equal(padMask(pad([5,0]))&127,JUMP)
 // A pad that reports fewer buttons than the standard layout is read safely.
 assert.equal(padMask({axes:[],buttons:[{pressed:true}]}),JUMP)
})

test('PlayStation pads are recognised by vendor or name and everything else shows the Xbox layout',()=>{
 assert.equal(family('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),'p')
 assert.equal(family('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'),'p')
 assert.equal(family('054c-09cc-Wireless Controller'),'p')
 assert.equal(family('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'),'x')
 assert.equal(family('Unknown Gamepad'),'x')
})

test('Without a controller there are no bits and no presses',()=>{
 assert.equal(padBits(0),0)
 assert.deepEqual(presses(0),[])
})

// Each test starts from the default bindings with nothing held.
const hold=(...codes:string[])=>{release();for(const c of codes)held.add(c)}
const clean=()=>{resetBindings();release()}

test('The old keys give the same bits as before bindings were data',()=>{
 clean()
 const bits=[LEFT,RIGHT,JUMP,USE,DASH,WARD,DROP]
 ;['KeyA','KeyD','KeyW','KeyE','KeyF','KeyG','KeyS'].forEach((k,j)=>{hold(k);assert.equal(mask(0),bits[j]);assert.equal(mask(1),0)})
 ;['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyK','KeyL','ShiftRight'].forEach((k,j)=>{hold(k);assert.equal(mask(1),bits[j]);assert.equal(mask(0),0)})
 hold('Space');assert.equal(mask(0),JUMP);assert.equal(mask(1),0)
 hold('KeyA','KeyW','ArrowRight');assert.equal(mask(0),LEFT|JUMP);assert.equal(mask(1),RIGHT)
 // A tap shorter than a frame still counts for the step that reads it.
 release();taps.add('KeyE');assert.equal(mask(0),USE)
 // Keys nobody bound do nothing.
 hold('KeyP','Enter','Mouse0');assert.equal(mask(0)|mask(1),0)
 assert.equal(bits.reduce((a,b)=>a|b)|SKILL,255)
})

test('The ability is bit 128, on Q for the first player and J for the second',()=>{
 clean()
 assert.equal(SKILL,128)
 hold('KeyQ');assert.equal(mask(0),SKILL);assert.equal(mask(1),0)
 hold('KeyJ');assert.equal(mask(1),SKILL);assert.equal(mask(0),0)
 // What classic play keeps of a mask.
 hold('KeyQ','KeyD');assert.equal(mask(0)&127,RIGHT)
 assert.equal(keyFor(0,SKILL),'Q');assert.equal(keyFor(1,SKILL),'J')
})

test('Rebinding moves a key and the old key stops working',()=>{
 clean()
 assert.deepEqual(rebind(0,'jump',0,'KeyI'),{ok:true,from:'KeyW'})
 assert.deepEqual(bindings[0].jump,['KeyI','Space'])
 hold('KeyW');assert.equal(mask(0),0)
 hold('KeyI');assert.equal(mask(0),JUMP)
 hold('Space');assert.equal(mask(0),JUMP)
 assert.deepEqual(owner('KeyI'),{player:0,action:'jump',slot:0})
 assert.equal(owner('KeyW'),null)
 // A second key is added in the empty slot, and can be taken away again, but never the last one.
 assert.deepEqual(rebind(0,'roll',1,'KeyV'),{ok:true,from:''})
 assert.deepEqual(bindings[0].roll,['KeyF','KeyV'])
 assert.deepEqual(rebind(0,'roll',0,''),{ok:true,from:'KeyF'})
 assert.deepEqual(bindings[0].roll,['KeyV'])
 assert.deepEqual(rebind(0,'roll',0,''),{ok:false,from:'KeyV'})
 assert.deepEqual(bindings[0].roll,['KeyV'])
 // The defaults themselves are never touched.
 assert.deepEqual(defaults[0].jump,['KeyW','Space'])
 clean()
})

test('A key in use trades places, within a player and across players, and is never on two actions',()=>{
 clean()
 const once=()=>{
  const all=bindings.flatMap(p=>Object.values(p).flat())
  assert.equal(new Set(all).size,all.length)
  for(const p of bindings)for(const list of Object.values(p))assert.ok(list.length>=1&&list.length<=2)
 }
 // Jump takes F from Roll; Roll gets W, which Jump held.
 assert.deepEqual(rebind(0,'jump',0,'KeyF'),{ok:true,from:'KeyW',moved:{player:0,action:'roll',code:'KeyW'}})
 assert.deepEqual(bindings[0].jump,['KeyF','Space']);assert.deepEqual(bindings[0].roll,['KeyW']);once()
 // Across players: the second player's attack takes the first player's E.
 assert.deepEqual(rebind(1,'attack',0,'KeyE'),{ok:true,from:'ArrowDown',moved:{player:0,action:'attack',code:'ArrowDown'}})
 assert.deepEqual(bindings[1].attack,['KeyE']);assert.deepEqual(bindings[0].attack,['ArrowDown']);once()
 hold('KeyE');assert.equal(mask(1),USE);assert.equal(mask(0),0)
 hold('ArrowDown');assert.equal(mask(0),USE);assert.equal(mask(1),0)
 // Into an empty second slot there is nothing to trade: an action with another key gives the code up...
 assert.deepEqual(rebind(1,'spell',1,'Space'),{ok:true,from:'',moved:{player:0,action:'jump',code:''}})
 assert.deepEqual(bindings[1].spell,['KeyL','Space']);assert.deepEqual(bindings[0].jump,['KeyF']);once()
 // ...and one that has only that key keeps it, and nothing changes.
 assert.deepEqual(rebind(1,'roll',1,'KeyG'),{ok:false,from:'',moved:{player:0,action:'spell',code:'KeyG'}})
 assert.deepEqual(bindings[1].roll,['KeyK']);assert.deepEqual(bindings[0].spell,['KeyG']);once()
 // An action's own two slots trade places.
 assert.deepEqual(rebind(1,'spell',0,'Space'),{ok:true,from:'KeyL'})
 assert.deepEqual(bindings[1].spell,['Space','KeyL']);once()
 clean()
})

test('A mouse button is a code like any key',()=>{
 clean()
 assert.deepEqual(rebind(0,'attack',0,'Mouse0'),{ok:true,from:'KeyE'})
 assert.deepEqual(rebind(0,'ability',1,'Mouse2'),{ok:true,from:''})
 hold('Mouse0');assert.equal(mask(0),USE)
 hold('Mouse2','Mouse0');assert.equal(mask(0),USE|SKILL)
 hold('KeyE');assert.equal(mask(0),0)
 for(const n of [0,1,2,3,4])assert.ok(bindable('Mouse'+n))
 assert.ok(!bindable('Mouse5'))
 assert.deepEqual(['Mouse0','Mouse1','Mouse2','Mouse3','Mouse4'].map(label),['Left mouse','Middle mouse','Right mouse','Mouse 4','Mouse 5'])
 clean()
})

test('Keys the game or the browser keeps cannot be bound',()=>{
 clean()
 const before=stored()
 for(const code of ['Escape','KeyH','Tab','F1','F5','F12','Backspace','Delete','ControlLeft','AltRight','MetaLeft','mouse0','Mouse5','Key A','<b>'])assert.deepEqual(rebind(0,'jump',0,code).ok,false,code)
 assert.equal(stored(),before)
 for(const code of ['KeyR','Digit1','Enter','ShiftLeft','Numpad0','Comma','IntlBackslash'])assert.ok(bindable(code),code)
 // No such player or slot beyond the second.
 assert.equal(rebind(2,'jump',0,'KeyI').ok,false)
 assert.deepEqual(rebind(1,'jump',7,'KeyI'),{ok:true,from:''})
 assert.deepEqual(bindings[1].jump,['ArrowUp','KeyI'])
 clean()
})

test('Reset puts every binding back',()=>{
 clean()
 rebind(0,'jump',0,'KeyI');rebind(1,'left',0,'Mouse1');rebind(0,'act',1,'KeyW')
 assert.notDeepEqual(bindings,defaults)
 const same=bindings
 resetBindings()
 assert.deepEqual(bindings,defaults)
 // The same array as before, so importers still hold the live bindings.
 assert.equal(bindings,same)
 hold('KeyW');assert.equal(mask(0),JUMP)
 rebind(0,'jump',0,'KeyI')
 assert.deepEqual(defaults[0].jump,['KeyW','Space'])
 clean()
})

test('Saved bindings come back, and bad saved data is ignored',()=>{
 clean()
 rebind(0,'jump',0,'KeyI');rebind(0,'attack',1,'Mouse0');rebind(1,'ability',0,'KeyE')
 const text=stored(),custom=JSON.parse(JSON.stringify(bindings))
 assert.equal(JSON.parse(text).v,1)
 resetBindings()
 assert.equal(restore(text),true)
 assert.deepEqual(bindings,custom)
 hold('Mouse0');assert.equal(mask(0),USE)
 const bad=(change:(d:{v:number,p:Record<string,unknown>[]})=>void)=>{const d=JSON.parse(text);change(d);return JSON.stringify(d)}
 for(const junk of [null,undefined,'','{','null','[]','42','"KeyW"','{"v":1}','{"v":1,"p":[]}','{"v":1,"p":[{},{}]}',
  bad(d=>{d.v=2}),bad(d=>{d.p.pop()}),bad(d=>{d.p.push(d.p[0])}),bad(d=>{delete d.p[0].jump}),bad(d=>{d.p[0].jump=[]}),bad(d=>{d.p[0].jump='KeyW'}),
  bad(d=>{d.p[0].jump=['KeyW','KeyX','KeyY']}),bad(d=>{d.p[0].jump=['Escape']}),bad(d=>{d.p[0].jump=[7]}),bad(d=>{d.p[1].jump=d.p[0].left}),bad(d=>{d.p[1]=null as never})]){
  assert.equal(restore(junk),false,String(junk))
  assert.deepEqual(bindings,custom)
 }
 clean()
})

test('Keys and buttons have short names',()=>{
 clean()
 assert.deepEqual(['KeyW','Space','ShiftRight','ShiftLeft','ArrowLeft','ArrowUp','Digit7','Enter','Numpad4','Comma','PageDown'].map(label),['W','Space','Right Shift','Left Shift','\u2190','\u2191','7','Enter','Num 4',',','Page Down'])
 assert.equal(keyFor(0,DROP),'S');assert.equal(keyFor(1,DROP),'Right Shift');assert.equal(keyFor(0,JUMP),'W')
 rebind(0,'act',0,'Mouse2');assert.equal(keyFor(0,DROP),'Right mouse')
 assert.equal(keyFor(0,0),'');assert.equal(keyFor(0,3),'')
 clean()
})

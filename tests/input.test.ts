import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stick,padMask,family,padBits,presses} from '../src/input.ts'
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
 // Pause, restart and the courier switch are menu presses, never movement.
 assert.equal(padMask(pad([5,8,9])),0)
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

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,JUMP,RIGHT,DROP,restart} from '../src/sim.ts'

test('Coyote jump works just after leaving a ledge and expires',()=>{
 for(const [air,expected] of [[3,true],[6,false]] as const){
  const s=create(0),p=s.p[0]
  Object.assign(p,{x:600,y:450,v:1,ground:false,air,support:-1})
  tick(s,[JUMP,0])
  assert.equal(p.v<0,expected)
 }
})
test('Jump pressed just before landing is buffered',()=>{
 const s=create(0),p=s.p[0]
 Object.assign(p,{x:80,y:640,v:3,ground:false,air:20,support:-1})
 tick(s,[JUMP,0])
 assert.equal(p.ground,true)
 tick(s,[JUMP,0])
 assert.ok(p.v<0)
})
test('Releasing direction slows airborne movement and reversing changes direction',()=>{
 const s=create(0),p=s.p[0]
 Object.assign(p,{x:600,y:380,v:0,dx:4,ground:false,air:20,support:-1})
 tick(s,[0,0])
 assert.equal(p.dx,3.6)
 tick(s,[1,0])
 assert.ok(p.dx<3.6)
})
test('Dropping through a platform clears a previous buffered jump',()=>{
 const s=create(22),p=s.p[0]
 s.count=0
 Object.assign(p,{x:300,y:509,v:0,ground:true,air:0,buffer:2,support:1})
 tick(s,[DROP,0])
 assert.ok(p.y>509)
 assert.equal(p.buffer,0)
})
test('Lift carries its rider and a full restart resets the board',()=>{
 const s=create(1),p=s.p[0]
 const lift=17
 const index=s.rails[lift]===undefined?Object.keys(s.rails).map(Number).find(i=>s.rails[i]===642)!:lift
 Object.assign(p,{x:610,y:642,ground:true,support:index})
 s.flags.p=1
 tick(s,[0,0])
 assert.ok(p.y<642)
 s.dead=1
 tick(s,[0,0])
 assert.equal(s.attempt,2)
 assert.equal(s.p[0].x,60)
 restart(s,true)
 assert.equal(s.t,0)
 assert.equal(s.flags.p,undefined)
})

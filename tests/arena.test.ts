import {test} from 'node:test'
import assert from 'node:assert/strict'
import {groups,maps,scene,matches,nextMap,pickups} from '../src/maps.ts'
import {tick,create,bladeAt,restart,USE,WARD,RIGHT,JUMP,DROP,type State} from '../src/sim.ts'
import {encode,decode,predictCopy} from '../src/wire.ts'

function steps(s:State,n:number,a=0,b=0){
 for(let j=0;j<n;j++)tick(s,[a,b])
}
test('All map groups cycle independently, including the original saved IDs',()=>{
 assert.deepEqual(Object.values(groups).map(g=>g.length),[16,7,4])
 assert.equal(nextMap(11),19)
 for(const g of Object.values(groups))assert.equal(nextMap(g.at(-1)!),g[0])
})
test('Both duel seats can win by shooting, through actual cooldowns and respawns',()=>{
 for(const i of [0,1]){
  const s=create(22)
  steps(s,180,USE,USE)
  assert.equal(s.bolts.length,0)
  steps(s,2200,i?0:USE,i?USE:0)
  assert.equal(s.flags['score'+i],5)
  assert.equal(s.winner,i)
  assert.equal(s.finish,30)
 }
})
test('Duel cover, cooldown, ward and simultaneous knockout',()=>{
 const s=create(23);steps(s,180+140,USE,USE)
 assert.equal(s.flags.hp0+s.flags.hp1,6)
 const a=create(22);steps(a,180);a.p[1].x=236
 steps(a,12,USE,WARD)
 assert.equal(a.flags.hp1,3)
 steps(a,1,0,USE)
 assert.equal(a.p[1].ward,0)
 assert.equal(a.flags.cd1,22)
 steps(a,1,0,USE)
 assert.equal(a.flags.cd1,21)
 const b=create(22);steps(b,180)
 Object.assign(b.flags,{hp0:1,hp1:1,score0:4,score1:4})
 steps(b,90,USE,USE)
 assert.equal(b.winner,2)
 assert.equal(b.flags.score0,5)
})
test('The crown only awards uncontested time, and players can drop from ledges',()=>{
 const s=create(24);steps(s,180)
 Object.assign(s.p[0],{x:570,y:373})
 Object.assign(s.p[1],{x:710,y:373})
 steps(s,90);assert.equal(s.flags.score0+s.flags.score1,0)
 steps(s,1,0,DROP)
 assert.ok(s.p[1].y>373)
 steps(s,899)
 assert.equal(s.winner,0)
 assert.equal(s.flags.score0,900)
})
test('Shard sequence advances on contact. All arenas can end with a timed draw.',()=>{
 const s=create(25);steps(s,180)
 for(let i=0;i<7;i++){
  const [x,y]=pickups[i]
  Object.assign(s.p[1],{x,y:y+30,v:0});steps(s,1)
  assert.equal(s.flags.score1,i+1)
 }
 assert.equal(s.winner,1)
 for(const n of groups.arena){
  const b=create(n);steps(b,7380);assert.equal(b.winner,2)
 }
})
test('Dial solutions need two different pads. A room transition carries time and acts as a checkpoint.',()=>{
 assert.ok(matches('cyan',1,2)&&matches('yellow',1,0)&&matches('violet',2,0))
 assert.ok(!matches('cyan',0,2))
 const s=create(19)
 s.flags.A=5;s.flags.B=3
 for(const p of s.p)Object.assign(p,{x:499,y:503})
 steps(s,40);assert.equal(s.flags.paired,0)
 s.p[1].x=781
 steps(s,23);assert.equal(s.flags.paired,0)
 steps(s,1);assert.equal(s.flags.paired,1)
 s.p.forEach((p,i)=>{[p.x,p.y]=scene(s).end[i]})
 steps(s,30);assert.equal(s.part,1);assert.equal(s.t,94)
 restart(s);assert.equal(s.part,1);assert.equal(s.t,94)
 restart(s,true);assert.equal(s.part,0);assert.equal(s.t,0)
})
test('Ambushes vary by seed, warn before impact and respect wards',()=>{
 const s=create(19,1,1,38),o=scene(s).items.find(o=>o.k==='blade')!
 const times=(seed:number)=>Array.from({length:888},(_,t)=>bladeAt({...s,t,seed},o))
 const list=times(s.seed)
 assert.notDeepEqual(list,times(s.seed+1))
 assert.deepEqual(list,times(s.seed))
 const t=list.findIndex((v,i)=>i>48&&v.phase===48)
 assert.ok(t>48&&list.slice(t-48,t).every(v=>v.warning&&!v.hot))
 s.t=t-1
 Object.assign(s.p[0],{x:o.x+22,y:o.y})
 const protectedState=predictCopy(s)
 tick(s,[0,0]);assert.ok(s.dead)
 tick(protectedState,[WARD,0]);assert.equal(protectedState.dead,0)
})
test('Wire snapshots round-trip physics and isolate prediction for every map',()=>{
 maps.forEach((m,n)=>{
  for(let part=0;part<(m.legs?.length||1);part++){
   const s=create(n,4,part,49531)
   steps(s,s.count);steps(s,6,RIGHT|JUMP|USE,WARD)
   const packet=decode(JSON.parse(encode(s,18,29,2)))
   assert.deepEqual(packet.s,s)
   assert.deepEqual(packet.ack,[18,29]);assert.deepEqual(packet.votes,[false,true])
   const future=predictCopy(s)
   steps(future,20,RIGHT,0)
   assert.deepEqual(packet.s,s)
  }
 })
})


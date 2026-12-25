// Run against an already running instance. No editor or admin endpoints.
import {readFileSync} from 'node:fs'
import {WebSocket} from 'ws'
import {decode} from '../src/wire.ts'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const origin=process.env.TEST_URL||'http://127.0.0.1:4173'
const peers=[]
async function open(type,props={}){
 const ws=new WebSocket(origin.replace(/^http/,'ws')+'/play',{origin})
 const p={ws,seq:0,send(type,data={}){ws.send(JSON.stringify({type,version:3,epoch:p.state?.s.epoch,...data}))}}
 peers.push(p)
 ws.on('message',v=>{
  const raw=JSON.parse(v),data=Array.isArray(raw)?decode(raw):raw
  if(data.type==='state')p.state=data
  if(data.type==='seat')p.seat=data
  if(data.type==='error')p.error=data.reason
 })
 ws.on('error',err=>p.error=err.message)
 ws.on('open',()=>p.send(type,props))
 await until(()=>p.seat||p.error,'connect')
 return p
}
async function until(fn,what,limit=10000){
 const deadline=Date.now()+limit
 while(!fn()){
  if(Date.now()>deadline)throw Error('Timeout '+what+' '+JSON.stringify(peers.map(p=>[p.state?.phase,p.state?.s.p.map(x=>x.x),p.error])))
  await delay(12)
 }
}
try{
 const a=await open('create')
 assert.ok(a.seat,a.error)
 const id=a.seat.id
 const b=await open('join',{id})
 assert.equal(b.seat?.seat,1,b.error)
 const c=await open('join',{id})
 assert.match(c.error,/full/)
 await until(()=>a.state?.ready.length===2&&b.state,'paired')
 a.send('hero',{hero:{name:'!Cobalt',skin:2}})
 await until(()=>b.state.heroes[0].name==='Cobalt','codename')
 assert.equal(b.state.heroes[0].skin,2)
 a.send('ready');b.send('ready')
 await until(()=>a.state.phase==='play'&&b.state.phase==='play','start')
 console.log('Private game started. Third seat rejected.')
 a.send('input',{batch:[[1,2],[2,2],[3,2],[4,2],[5,0]],x:1100})
 await until(()=>a.state.ack[0]===5&&b.state.ack[0]===5&&!a.state.s.p[0].dx&&!b.state.s.p[0].dx,'movement')
 assert.equal(a.state.s.p[0].x,74)
 assert.equal(b.state.s.p[0].x,74)
 b.ws.close()
 await until(()=>a.state.phase==='away','pause')
 const d=await open('resume',{id,token:b.seat.token})
 await until(()=>d.state?.phase==='play'&&a.state.phase==='play','resume')
 assert.equal(d.state.s.p[0].x,74)
 a.send('vote')
 await until(()=>d.state.votes[0],'vote')
 d.send('vote')
 await until(()=>d.state.s.attempt===2&&a.state.s.attempt===2,'reset')
 assert.equal(a.state.s.p[0].x,62)
 console.log('Authoritative movement, sync, reconnect and reset passed.')
 const r=await open('create',{level:12})
 const z=await open('join',{id:r.seat.id})
 await until(()=>r.state?.ready.length===2&&z.state,'race lobby')
 r.send('ready');z.send('ready')
 await until(()=>r.state.phase==='play'&&z.state.phase==='play','race start')
 assert.equal(r.state.s.level,12)
 assert.ok(r.state.s.count>0)
 await until(()=>!r.state.s.count&&!z.state.s.count,'race countdown')
 z.send('input',{batch:[[1,2],[2,2],[3,2],[4,0]]})
 await until(()=>r.state.ack[1]===4,'race movement')
 assert.ok(r.state.s.p[1].x>56)
 assert.equal(r.state.s.p[0].x,56)
 assert.equal(a.state.s.level,0)
 console.log('Race countdown, lane independence, character sync and room isolation passed.')
 if(process.env.REPLAYS){
  // Use an unopposed player on the running course. Read normal server snapshots.
  r.send('vote');z.send('vote')
  await until(()=>r.state.s.attempt===2&&r.state.s.count<10,'countdown reset')
  const inputs=JSON.parse(readFileSync(process.env.REPLAYS+'/12.json','utf8')).slice(180-r.state.s.count)
  const finish=Date.now()+13000
  while(inputs.length&&r.state.phase==='play'){
   if(Date.now()>finish)throw Error('Race replay timeout')
   const available=12-(r.seq-r.state.ack[0])
   if(available>0)r.send('input',{batch:inputs.splice(0,Math.min(available,8)).map(([m])=>[++r.seq,m])})
   await delay(3)
  }
  await until(()=>r.state.phase==='won'&&z.state.phase==='won','race result',3000)
  assert.equal(r.state.s.winner,0)
  assert.deepEqual(r.state.s,z.state.s)
  r.send('ready');z.send('ready')
  await until(()=>r.state.phase==='play'&&z.state.phase==='play'&&z.state.s.level===13,'next course')
  console.log('Both clients received the same race result and advanced.')
 }
}finally{for(const p of peers)p.ws.close()}

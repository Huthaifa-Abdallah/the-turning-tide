import {encode} from './wire.ts'
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {randomBytes,randomInt} from 'node:crypto'
import {extname,join} from 'node:path'
import {WebSocket,WebSocketServer} from 'ws'
import {maps,nextMap,profile} from './maps.ts'
import {create,tick,restart,type State} from './sim.ts'
import {questUpgrade} from './quest/room.ts'
import {arenaUpgrade,tickRooms} from './arena/room.ts'

// Only files in the compiled public bundle are served. Never expose source or logs.
const files=new Map<string, Buffer>()
function collect(path:string){
 for(const e of readdirSync(join('dist',path),{withFileTypes:true})){
  const name=path+'/'+e.name
  if(e.isDirectory())collect(name)
  else files.set(name,readFileSync(join('dist',name)))
 }
}
collect('')
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.webmanifest':'application/manifest+json'}
const server=createServer((req,res)=>{
 const path=req.url?.split('?')[0] || '/'
 if(path==='/health'){res.end('ready');return}
 const name=path==='/'?'/index.html':path
 const body=files.get(name)
 if(!body||!['GET','HEAD'].includes(req.method||'')){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[extname(name)]||'application/octet-stream',
 'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
 'Cache-Control':name==='/index.html'||name==='/sw.js'||name==='/manifest.webmanifest'?'no-store':'public, max-age=3600'})
 res.end(body)
})
const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
const rooms=new Map<string,Room>()
const capacity=Number(process.env.MAX_ROOMS||16)
const rates=new Map<string,number>()
setInterval(()=>rates.clear(),60000).unref()
type Frame={n:number,m:number}
function seat(i:number){return {hero:profile(i),token:randomBytes(24).toString('hex'),ws:null as WebSocket|null,ready:false,ack:0,last:0,seq:0,
 queue:[] as Frame[],miss:0,vote:0,ping:0}}
type Seat=ReturnType<typeof seat>
type Room={id:string,seats:Seat[],s:State,phase:'lobby'|'play'|'won',until:number,round:number,clock:number}
function makeId(){
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from({length:10},()=>chars[randomInt(chars.length)]).join('')
}
function send(ws:WebSocket|null,obj:unknown){if(ws?.readyState===1)ws.send(JSON.stringify(obj))}
function fail(ws:WebSocket,reason:string){send(ws,{type:'error',reason});ws.close(1008)}
function clear(q:Seat){
 q.last=q.seq=q.ack=q.miss=q.vote=0;q.queue=[]
}
function flush(r:Room){r.seats.forEach(clear)}
function phase(r:Room){return r.seats.some(q=>!q.ws)?'away':r.phase}
function publicOrigin(host:string){
 if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))return
 if(process.env.PUBLIC_ORIGIN)return process.env.PUBLIC_ORIGIN
 try{
  const log=process.env.TIDE_TUNNEL_LOG
  if(log)return readFileSync(log,'utf8').match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0]
 }catch{}
}
function snapshot(r:Room,fast=false){
 if(fast){
  const [a,b]=r.seats,now=Date.now()
  const msg=encode(r.s,a.ack,b.ack,+(a.vote>now)|((+(b.vote>now))<<1))
  for(const q of r.seats)if(q.ws?.readyState===1&&q.ws.bufferedAmount<8192)q.ws.send(msg)
  return
 }
 const {checkpoint,...s}=r.s
 const msg=JSON.stringify({type:'state',s,cp:!!checkpoint,phase:phase(r),ack:r.seats.map(q=>q.ack),
  heroes:r.seats.map(q=>q.hero),ready:r.seats.map(q=>q.ready),votes:r.seats.map(q=>q.vote>Date.now()),left:Math.ceil((r.until-Date.now())/1000)})
 for(const q of r.seats)if(q.ws?.readyState===1&&q.ws.bufferedAmount<64000)q.ws.send(msg)
}
function next(r:Room,level:number){
 r.s=create(level,r.s.epoch+1,0,randomInt(65536));flush(r)
 r.seats.forEach(q=>q.ready=false)
 r.phase='lobby';snapshot(r)
}
server.on('upgrade',(req,socket,head)=>{
 let origin
 try{origin=new URL(req.headers.origin||'')}catch{socket.destroy();return}
 if(origin.host!==req.headers.host||!['https:','http:'].includes(origin.protocol)){socket.destroy();return}
 if(req.url==='/quest'){questUpgrade(req,socket,head);return}
 if(req.url==='/arena'){arenaUpgrade(req,socket,head);return}
 if(req.url!=='/play'||wss.clients.size>capacity*3+12){socket.destroy();return}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
})
wss.on('connection',(ws,req)=>{
 req.socket.setNoDelay(true)
 const ip=req.socket.remoteAddress||''
 let room:Room|undefined,player:Seat|undefined
 let frames=0,window=Date.now(),alive=Date.now()
 const check=setInterval(()=>{
  if(Date.now()-alive>10000||!room){ws.terminate();return}
  ws.ping()
 },4500)
 ws.on('pong',()=>alive=Date.now())
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
  clearInterval(check)
  if(room&&player&&player.ws===ws){
   player.ws=null
   room.until=Date.now()+60000
   room.s.epoch++;flush(room);snapshot(room)
  }
 })
 ws.on('message',(buf,binary)=>{
  if(ws.readyState!==1)return
  if(Date.now()-window>1000){window=Date.now();frames=0}
  if(binary||++frames>100)return fail(ws,'Message limit reached.')
  let msg
  try{msg=JSON.parse(buf.toString())}catch{return fail(ws,'Invalid message.')}
  if(!msg||typeof msg.type!=='string')return fail(ws,'Unexpected message.')
  if(!room||!player){
   const attempts=(rates.get(ip)??0)+1;rates.set(ip,attempts)
   if(attempts>80)return fail(ws,'Too many attempts. Retry in one minute.')
   if(msg.version!==3)return fail(ws,'Refresh to update your game.')
   if(msg.type==='create'){
    if(rooms.size>=capacity)return fail(ws,'All rooms are busy. Try again soon.')
    let id=makeId()
    while(rooms.has(id))id=makeId()
    player=seat(0)
    room={id,seats:[player],s:create([12,22].includes(msg.level)?msg.level:0,1,0,randomInt(65536)),phase:'lobby',until:Date.now()+600000,round:0,clock:0}
    rooms.set(id,room)
   }else{
    const found=rooms.get(msg.id)
    if(!found||Date.now()>=found.until)return fail(ws,'Room expired or code incorrect.')
    if(msg.type==='resume'){
     player=found.seats.find(q=>q.token===msg.token)
     if(!player)return fail(ws,'Seat expired. Create a new room.')
     const old=player.ws
     player.ws=null
     old?.close(4001)
     found.s.epoch++;flush(found)
    }else if(msg.type==='join'&&found.seats.length===1&&found.seats[0].ws){
     player=seat(1);found.seats.push(player)
    }else return fail(ws,'Room full or host disconnected.')
    room=found
   }
   if(msg.type!=='resume')player.hero=profile(room.seats.indexOf(player),msg.hero)
   player.ws=ws
   if(room.seats.every(q=>q.ws))room.until=room.phase==='play'?Infinity:Date.now()+600000
   send(ws,{type:'seat',publicOrigin:publicOrigin(req.headers.host||''),id:room.id,seat:room.seats.indexOf(player),token:player.token})
   snapshot(room);return
  }
  const r=room,q=player
  if(q.ws!==ws)return
  if(msg.type==='time')return send(ws,{type:'time',at:Number(msg.at)})
  if(msg.epoch!==r.s.epoch||phase(r)==='away')return
  if(msg.type==='hero'&&r.phase==='lobby'){
   q.hero=profile(r.seats.indexOf(q),msg.hero);q.ready=false;snapshot(r)
  }else if(msg.type==='select'&&q===r.seats[0]&&r.phase!=='play'&&Number.isInteger(msg.level)&&maps[msg.level]){
   next(r,msg.level)
  }else if(msg.type==='ready'&&r.seats.length===2&&r.phase!=='play'){
   q.ready=!q.ready
   if(r.seats.every(q=>q.ready)){
    if(r.phase==='won')next(r,nextMap(r.s.level))
    r.phase='play';r.until=Infinity;flush(r)
   }
   snapshot(r)
  }else if(r.phase==='play'){
   if(msg.type==='input'&&Array.isArray(msg.batch)&&msg.batch.length<=8){
    for(const f of msg.batch){
     if(!Array.isArray(f)||!Number.isSafeInteger(f[0])||f[0]<=q.seq||!Number.isInteger(f[1])||f[1]<0||f[1]>127)continue
     q.seq=f[0];q.queue.push({n:f[0],m:f[1]})
    }
    if(q.queue.length>12){
     // Trim stale input on a burst, retaining short taps where possible.
     while(q.queue.length>6){
      const duplicate=q.queue.findIndex((v,j)=>j>0&&v.m===q.queue[j-1].m)
      q.queue.splice(duplicate<0?0:duplicate-1,1)
     }
    }
   }else if(msg.type==='vote'){
    q.vote=Date.now()+5000
    if(r.seats.every(q=>q.vote>Date.now())){restart(r.s,true);flush(r)}
    snapshot(r)
   }else if(msg.type==='ping'&&Date.now()-q.ping>500&&Number.isFinite(msg.x)&&Number.isFinite(msg.y)){
    q.ping=Date.now()
    for(const other of r.seats)send(other.ws,{type:'ping',x:msg.x,y:msg.y,seat:r.seats.indexOf(q)})
   }
  }
 })
})
function consume(q:Seat){
 const f=q.queue.shift()
 if(f){q.ack=f.n;q.last=f.m;q.miss=0}
 else if(++q.miss>6)q.last=0
 return q.last
}
let last=performance.now(),debt=0
setInterval(()=>{
 const now=performance.now()
 debt=Math.min(100,debt+now-last);last=now
 while(debt>=1000/60){
  debt-=1000/60
  tickRooms()
  for(const r of rooms.values()){
   if(Date.now()>r.until){
    rooms.delete(r.id)
    for(const q of r.seats)if(q.ws)fail(q.ws,'Room expired. Start a new room.')
   }else if(phase(r)==='play'){
    const epoch=r.s.epoch
    tick(r.s,r.seats.map(consume))
    if(epoch!==r.s.epoch)flush(r)
    if(r.s.finish>=30){
     r.phase='won';r.until=Date.now()+600000
     r.seats.forEach(q=>q.ready=false);snapshot(r)
    }else if((r.s.t+r.s.count)%2===0)snapshot(r,true)
   }else if(++r.clock%60===0)snapshot(r)
  }
 }
},5)
server.listen(Number(process.env.PORT||4173),process.env.HOST||'127.0.0.1',()=>{
 console.log('The Turning Tide • http://localhost:'+ (process.env.PORT||4173))
})


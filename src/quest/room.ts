// Story mode rooms on the server: up to five seats, one shared game stepped here and sent to everyone.
import {WebSocket,WebSocketServer} from 'ws'
import {randomBytes,randomInt} from 'node:crypto'
import type {IncomingMessage} from 'node:http'
import type {Duplex} from 'node:stream'
import {create,tick,advance,buy,prologue,STAGES,type S} from './sim.ts'
import {goods} from './story.ts'
type Seat={token:string,ws:WebSocket|null,name:string,pick:number,ready:boolean,mask:number,seen:number}
// lv is the stage the host chose to start on.
type Room={id:string,seats:Seat[],s:S|null,until:number,clock:number,lv:number}
const rooms=new Map<string,Room>()
const capacity=Number(process.env.MAX_ROOMS||16)
const wss=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false})
export function questUpgrade(req:IncomingMessage,socket:Duplex,head:Buffer){
 if(wss.clients.size>capacity*5+10){socket.destroy();return}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
}
const send=(ws:WebSocket|null,obj:unknown)=>{if(ws?.readyState===1)ws.send(JSON.stringify(obj))}
const fail=(ws:WebSocket,reason:string)=>{send(ws,{type:'error',reason});ws.close(1008)}
function makeId(){
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from({length:8},()=>chars[randomInt(chars.length)]).join('')
}
const clean=(v:unknown,i:number)=>(typeof v==='string'?v:'').replace(/[^\p{L}\p{N} ]/gu,'').trim().slice(0,12)||'Climber '+(i+1)
function tell(r:Room){
 const msg={type:'room',playing:!!r.s,lv:r.lv,seats:r.seats.map(q=>({name:q.name,pick:q.pick,ready:q.ready,on:!!q.ws}))}
 for(const q of r.seats)send(q.ws,msg)
}
// Numbers are rounded on the way out. The server keeps the exact ones.
const round=(_:string,v:unknown)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100)/100:v
function snapshot(r:Room){
 const msg=JSON.stringify({type:'s',s:r.s},round)
 for(const q of r.seats)if(q.ws?.readyState===1&&q.ws.bufferedAmount<96000)q.ws.send(msg)
}
wss.on('connection',ws=>{
 let room:Room|undefined,seat:Seat|undefined,count=0,window=Date.now(),alive=Date.now()
 const check=setInterval(()=>{if(Date.now()-alive>12000||!room){ws.terminate();return}ws.ping()},4500)
 ws.on('pong',()=>alive=Date.now())
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
  clearInterval(check)
  if(!room||!seat||seat.ws!==ws)return
  seat.ws=null;seat.mask=0;seat.ready=false
  if(!room.s){
   // Before the climb starts an empty seat is simply removed. The first one left becomes host.
   room.seats.splice(room.seats.indexOf(seat),1)
   if(!room.seats.length){rooms.delete(room.id);return}
  }
  if(room.seats.every(q=>!q.ws))room.until=Date.now()+600000
  tell(room)
 })
 ws.on('message',(buf,binary)=>{
  if(ws.readyState!==1)return
  if(Date.now()-window>1000){window=Date.now();count=0}
  if(binary||++count>120)return fail(ws,'Message limit reached.')
  let msg
  try{msg=JSON.parse(buf.toString())}catch{return fail(ws,'Invalid message.')}
  if(!msg||typeof msg.type!=='string')return fail(ws,'Unexpected message.')
  if(!room||!seat){
   if(msg.type==='create'){
    if(rooms.size>=capacity)return fail(ws,'All rooms are busy. Try again soon.')
    let id=makeId()
    while(rooms.has(id))id=makeId()
    room={id,seats:[],s:null,until:Infinity,clock:0,lv:0};rooms.set(id,room)
   }else{
    const found=rooms.get(String(msg.id))
    if(!found)return fail(ws,'No party with that code.')
    if(msg.type==='resume'){
     seat=found.seats.find(q=>q.token===msg.token)
     if(!seat)return fail(ws,'Your seat is gone. Ask the host for a new party.')
     seat.ws?.close(4001)
    }else if(msg.type!=='join')return fail(ws,'Unexpected message.')
    else if(found.s)return fail(ws,'That party is already on the road.')
    else if(found.seats.length>=5)return fail(ws,'That party is full.')
    room=found
   }
   if(!seat){seat={token:randomBytes(24).toString('hex'),ws:null,name:clean(msg.name,room.seats.length),pick:-1,ready:false,mask:0,seen:0};room.seats.push(seat)}
   seat.ws=ws;room.until=Infinity
   send(ws,{type:'seat',id:room.id,you:room.seats.indexOf(seat),token:seat.token})
   tell(room);if(room.s)snapshot(room)
   return
  }
  const r=room,q=seat,i=r.seats.indexOf(q)
  if(q.ws!==ws)return
  if(!r.s){
   if(msg.type==='pick'&&Number.isInteger(msg.h)&&msg.h>=0&&msg.h<5&&!r.seats.some(o=>o!==q&&o.pick===msg.h)){q.pick=msg.h;q.ready=false;tell(r)}
   else if(msg.type==='ready'&&q.pick>=0){q.ready=!q.ready;tell(r)}
   else if(msg.type==='stage'&&i===0&&Number.isInteger(msg.lv)&&msg.lv>=0&&msg.lv<STAGES){r.lv=msg.lv;tell(r)}
   else if(msg.type==='start'&&i===0&&r.seats.every(o=>o.ready&&o.pick>=0)){
    r.s=create(r.seats.map(o=>o.pick),randomInt(1,2**31),r.lv)
    // A climb from the valley opens with the scene of the night she was taken. The host, in the first seat, clicks it on for everyone.
    if(!r.lv)prologue(r.s)
    tell(r);snapshot(r)
   }
   return
  }
  if(msg.type==='in'&&Number.isInteger(msg.m)&&msg.m>=0&&msg.m<256)q.mask=msg.m
  else if(msg.type==='buy'&&Number.isInteger(msg.k)&&goods[msg.k]){buy(r.s,i,goods[msg.k]);snapshot(r)}
  else if(msg.type==='next'&&i===0&&r.s.stage===1){advance(r.s);snapshot(r)}
 })
})
let last=performance.now(),debt=0
setInterval(()=>{
 const now=performance.now()
 debt=Math.min(100,debt+now-last);last=now
 while(debt>=1000/60){
  debt-=1000/60
  for(const r of rooms.values()){
   if(Date.now()>r.until){rooms.delete(r.id);continue}
   if(!r.s)continue
   r.seats.forEach((q,i)=>{r.s!.p[i].away=!q.ws})
   tick(r.s,r.seats.map(q=>q.mask))
   // Twenty messages a second while playing, two a second while the party rests at camp.
   if(++r.clock%(r.s.stage&&r.s.stage!==2?30:3)===0)snapshot(r)
  }
 }
},5).unref()

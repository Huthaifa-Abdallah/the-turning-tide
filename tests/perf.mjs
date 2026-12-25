import {WebSocket} from 'ws'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
const url=process.env.TEST_URL||'http://127.0.0.1:4173',version=Number(process.env.PROTO||3)
const stats=a=>{a.sort((x,y)=>x-y);return [a.length,...[.5,.95].map(f=>a[Math.floor(f*a.length)]?.toFixed(2))]}
function seat(type,id){
 const ws=new WebSocket(url.replace('http','ws')+'/play',{origin:url})
 const client={send:m=>ws.send(JSON.stringify(m)),rtt:[],bytes:[],ws}
 ws.on('open',()=>client.send({type,id,version}))
 ws.on('message',raw=>{
  const msg=JSON.parse(raw)
  if(msg.type==='seat')client.id=msg.id
  if(msg.type==='state')client.state=msg
  if(msg.type==='time')client.rtt.push(performance.now()-msg.at)
  if(Array.isArray(msg)||msg.type==='tick'||msg.phase==='play')client.bytes.push(raw.length)
  if(msg.type==='error')throw Error(msg.reason)
 })
 return client
}
async function until(condition){for(let i=0;i<150;i++){if(condition())return;await wait(50)}throw Error('No reply')}
if(!process.env.RENDER_ONLY){
 const a=seat('create');await until(()=>a.id)
 const b=seat('join',a.id);await until(()=>a.state?.ready.length===2&&b.state)
 for(const c of [a,b])c.send({type:'ready',epoch:c.state.s.epoch})
 await until(()=>a.bytes.length)
 for(let i=0;i<32;i++){a.send({type:'time',at:performance.now()});await wait(115)}
 await wait(450)
 console.log(url,'RTT count,median,p95 ms',stats(a.rtt),'Snapshot count,median,p95 bytes',stats(a.bytes))
 a.ws.close();b.ws.close()
}
if(!process.env.NET_ONLY){
 const br=await chromium.launch({headless:true,channel:'chrome',args:['--disable-gpu']})
 try{
 const p=await br.newPage({viewport:{width:1280,height:800}})
 await p.addInitScript(()=>{
   const original=window.requestAnimationFrame.bind(window)
   window.times=[];window.frames=[]
   window.requestAnimationFrame=fn=>original(t=>{let before=performance.now();fn(t);window.times.push(performance.now()-before);window.frames.push(t)})
 })
 await p.goto(url);await p.click('#local');await p.selectOption('#level','7');await p.click('#go')
 await p.waitForTimeout(1300)
 await p.evaluate(()=>{window.times=[];window.frames=[]})
 await p.waitForTimeout(5000)
 const [times,frames]=await p.evaluate(()=>[window.times,window.frames])
 console.log('Room 08 RAF callbacks count, median, p95 ms',stats(times),'avg FPS',Math.round(1000*(frames.length-1)/(frames.at(-1)-frames[0])))
 }finally{await br.close()}
}

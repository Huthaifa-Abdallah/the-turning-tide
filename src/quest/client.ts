// Story mode on the page: choosing champions, the online lobby, play, the trader's stall, the road map and the ending.
// The rules live in sim.ts. A local game steps them here; an online game shows what the server sends.
import {create,tick,advance,buy,blocked,price,pack,unpack,world,threat,EV,HIT,ACT,HEARTS,STAGES,type S} from './sim.ts'
import {drawQuest,loadQuestArt,type View} from './draw.ts'
import {stages,stations,talk,goods,heroName,heroTint,heroWho,kits,spellName,speaker,lastWords,farewell,bellLines,pimHello,foeTips,causes,type Line} from './story.ts'
import {sfx,song,type Sfx} from '../audio.ts'
import {portrait,stagePortrait} from '../ui/characters.ts'
import {openStall} from './shop.ts'
export type Shell={
 modal:(type:string,html:string,cls?:string)=>void,close:()=>void,open:()=>boolean,dialog:()=>string,toast:(text:string)=>void,
 btn:(id:string,label:string,cls?:string)=>string,read:(k:string)=>string|null,save:(k:string,v:string)=>void,
 masks:()=>number[],show:(chapter:string,title:string,players:number)=>void,stat:(text:string)=>void,home:(message?:string)=>void,
 actKey:(i:number)=>string,motion:()=>boolean,canvas:HTMLCanvasElement
}
let shell:Shell
export function setup(v:Shell){shell=v}
const $=(id:string)=>document.getElementById(id)!
type Seat={name:string,pick:number,ready:boolean,on:boolean}
type Run={s:S,net:boolean,me:number[],names:string[],seen:number,stage:number,lv:number,said:Line[],prev:number[],
 // stop is a short freeze after a telling blow and held the keys pressed during it. warned are foes already heard winding up,
 // tips how long each kind's advice has been shown, nudge the kind whose guard just turned a blow.
 stop:number,held:number[],warned:Set<number>,beep:number,tips:number[],nudge:{k:number,left:number}}
let run:Run|null=null,socket:WebSocket|null=null,room={id:'',token:'',you:0,seats:[] as Seat[],playing:false},auth:S|null=null,authAt=0,acc=0,sent=-1,sentAt=0,retries=0
const view:View={sparks:[],line:null,banner:null,hint:'',me:[],names:[],shake:0,flash:0,cy:0,words:[],rings:[],blame:null,sting:{side:0,age:9999},swung:[],recoil:[],tide:false}
export const active=()=>!!run||!!socket
const cue=(name:string)=>sfx(name as Sfx)

// ---- choosing champions -------------------------------------------------------------------------------------
const faces=(row:number,chosen:number,taken:number[])=>'<div class="qpick">'+heroName.map((name,h)=>
 '<button class="qhero" data-row="'+row+'" data-h="'+h+'" aria-pressed="'+(chosen===h)+'" '+(taken.includes(h)&&chosen!==h?'disabled':'')+' style="--element:'+heroTint[h]+'">'+stagePortrait(...heroWho[h])+'<b>'+name+'</b><i>'+kits[h].weapon+'</i></button>').join('')+
 '<button class="qhero lost" disabled style="--element:#9fb4cc">'+portrait(1,2)+'<b>Glacier</b><i>Taken by the Rens</i></button></div>'
const pitch='<p class="qlead">The Rens have taken Princess Glacier up Mount Hollowhorn. Climb eight stages, each with its own trial, and bring her home.</p>'
export function openLocal(players:number){
 const picks=[Number(shell.read('qpick0')??0)%5,Number(shell.read('qpick1')??3)%5].slice(0,players)
 if(players>1&&picks[0]===picks[1])picks[1]=(picks[0]+1)%5
 const saved=unpack(shell.read('quest'+players)||'')
 // For testing a stage on its own: add ?stage=7 to the address to start a new climb there.
 const asked=Number(new URLSearchParams(location.search).get('stage')),first=asked>=1&&asked<=STAGES?asked-1:0
 const paint=()=>{
  shell.modal('qlocal','<small>Story mode · '+(players>1?'Same keyboard':'Single player')+'</small><h2>The Road to Hollowhorn</h2>'+pitch+
   picks.map((h,i)=>'<h3 class="qwho" style="color:'+heroTint[h]+'">'+(players>1?'Player '+(i+1)+' · ':'')+heroName[h]+' <em>'+kits[h].hint+'</em></h3>'+faces(i,h,picks)).join('')+
   '<p class="qnote">Five hearts each. Coins are shared. '+(players<5?'One champion you leave behind will cross your path.':'')+'</p>'+
   shell.btn('qgo','Begin the climb')+(saved&&saved.lv>0?shell.btn('qresume','Continue from stage '+(saved.lv+1)+' · '+stages[saved.lv].name,'action'):'')+shell.btn('qcancel','Cancel','local'),'wide')
  document.querySelectorAll<HTMLButtonElement>('.qhero[data-h]').forEach(b=>b.onclick=()=>{picks[Number(b.dataset.row)]=Number(b.dataset.h);paint()})
  $('qcancel').onclick=()=>shell.home()
  $('qgo').onclick=()=>{picks.forEach((h,i)=>shell.save('qpick'+i,String(h)));begin(create(picks,crypto.getRandomValues(new Uint32Array(1))[0],first),false,picks.map((_,i)=>i),[])}
  if(saved&&saved.lv>0)$('qresume').onclick=()=>begin(saved,false,saved.p.map((_,i)=>i),[])
 }
 paint()
}
// ---- online rooms -------------------------------------------------------------------------------------------
function send(data:object){if(socket?.readyState===1)socket.send(JSON.stringify(data))}
export function openOnline(kind:'create'|'join'|'resume',code=''){
 if(kind==='join'&&!code){
  shell.modal('qjoin','<small>Story mode</small><h2>Join a party</h2><p>Enter the code from your host.</p><form id="qform"><input class="field" id="qcode" aria-label="Party code" required autocomplete="off" placeholder="Party code" maxlength="8">'+shell.btn('qenter','Join party')+'</form>'+shell.btn('qcancel','Cancel','local'))
  $('qcancel').onclick=()=>shell.home();($('qcode') as HTMLInputElement).focus()
  $('qform').onsubmit=e=>{e.preventDefault();openOnline('join',($('qcode') as HTMLInputElement).value.toUpperCase().replace(/[^A-Z0-9]/g,''))}
  return
 }
 shell.modal('qwait','<small>Story mode</small><h2>'+(kind==='resume'?'Finding your party…':'Opening the road…')+'</h2>'+shell.btn('qcancel','Cancel','local'))
 $('qcancel').onclick=()=>leave()
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/quest')
 socket=ws
 ws.onopen=()=>send(kind==='resume'?{type:'resume',id:room.id,token:room.token}:{type:kind,id:code,name:(shell.read('name0')||'').slice(0,12)})
 ws.onmessage=e=>{
  let msg;try{msg=JSON.parse(e.data)}catch{return}
  if(msg.type==='error'){const text=String(msg.reason);socket=null;ws.close();leave(text);return}
  if(msg.type==='seat'){room.id=msg.id;room.token=msg.token;room.you=msg.you;retries=0;history.replaceState(null,'','#story-'+room.id)}
  if(msg.type==='room'){
   room.seats=msg.seats;room.playing=msg.playing
   if(!room.playing){run=null;lobby()}
   else if(run)run.names=room.seats.map(q=>q.name)
  }
  if(msg.type==='s'){
   auth=msg.s as S;authAt=performance.now()
   if(!run||!run.net)begin(structuredClone(auth),true,[room.you],room.seats.map(q=>q.name))
  }
 }
 ws.onclose=()=>{
  if(socket!==ws)return
  socket=null
  // A dropped line during the climb: try to take the same seat again.
  if(run?.net&&room.token&&retries++<6){shell.toast('Connection lost. Trying again…');setTimeout(()=>{if(run?.net&&!socket)openOnline('resume')},1500);return}
  leave('The connection to the party was lost.')
 }
}
function lobby(){
 const me=room.seats[room.you],host=room.you===0,taken=room.seats.map(q=>q.pick)
 const link=location.origin+location.pathname+'#story-'+room.id
 const ready=room.seats.every(q=>q.ready&&q.pick>=0)
 shell.modal('qlobby','<small>Story mode · party of '+room.seats.length+'</small><h2>Gather your party</h2><p>Up to five can climb. Share this code: <b class="code">'+room.id+'</b></p>'+
  '<button class="edit" id="qlink">Copy invite link</button>'+
  '<ul class="qseats">'+room.seats.map((q,i)=>'<li style="--element:'+(q.pick>=0?heroTint[q.pick]:'#8fa6c2')+'">'+(q.pick>=0?portrait(...heroWho[q.pick]):'<i class="portrait empty"></i>')+'<b>'+esc(q.name)+(i===room.you?' (you)':'')+'</b><span>'+(q.pick>=0?heroName[q.pick]+' · '+kits[q.pick].weapon:'Choosing…')+'</span><em>'+(!q.on?'Away':q.ready?'Ready':'Not ready')+'</em></li>').join('')+'</ul>'+
  faces(0,me.pick,taken)+
  '<p class="qnote">More climbers bring more Rens. Coins are shared, so nobody is left poor.'+(room.seats.length<5?' One champion nobody chooses will cross your path.':'')+'</p>'+
  shell.btn('qready',me.ready?'Not ready':'Ready','action'+(me.ready?'':' gold'))+(host?shell.btn('qgo','Begin the climb','action'+(ready?' gold':'')):'<p class="qnote">The host begins the climb when everyone is ready.</p>')+shell.btn('qcancel','Leave party','local'),'wide')
 document.querySelectorAll<HTMLButtonElement>('.qhero[data-h]').forEach(b=>b.onclick=()=>send({type:'pick',h:Number(b.dataset.h)}))
 $('qlink').onclick=async()=>{try{await navigator.clipboard.writeText(link);shell.toast('Invite link copied.')}catch{shell.toast(link)}}
 $('qready').onclick=()=>{if(me.pick<0)shell.toast('Choose a champion first.');else send({type:'ready'})}
 $('qcancel').onclick=()=>leave()
 if(host){($('qgo') as HTMLButtonElement).disabled=!ready;$('qgo').onclick=()=>send({type:'start'})}
}
const esc=(v:string)=>v.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]!))
// ---- play ---------------------------------------------------------------------------------------------------
function begin(s:S,net:boolean,me:number[],names:string[]){
 loadQuestArt()
 run={s,net,me,names,seen:net?s.evn:0,stage:-1,lv:-1,said:[],prev:[],stop:0,held:[],warned:new Set(),beep:0,tips:[],nudge:{k:-1,left:0}}
 view.words=[];view.rings=[];view.blame=null;view.sting={side:0,age:9999};view.swung=[];view.recoil=[];view.tide=false;view.sparks=[];view.line=null;view.me=me;view.names=names;acc=0;sent=-1
 shell.close();shell.show('Story mode','The Road to Hollowhorn',net?1:me.length)
 // The same ?stage= address used for testing also lets a test look at the running game.
 if(new URLSearchParams(location.search).has('stage'))Object.assign(window,{questState:()=>run?.s,questWorld:()=>run&&world(run.s)})
}
export function leave(message=''){
 const ws=socket;socket=null;ws?.close()
 run=null;auth=null;room.token='';room.playing=false
 if(location.hash.startsWith('#story-'))history.replaceState(null,'',location.pathname)
 shell.home(message)
}
export function askLeave(){
 shell.modal('qquit','<small>Story mode</small><h2>Leave the climb?</h2><p>'+(run?.net?'Your party goes on without you. You can come back with the same link while they play.':'Your progress is kept at the last camp.')+'</p>'+shell.btn('qleave','Leave')+shell.btn('qstay','Keep climbing','action'))
 $('qleave').onclick=()=>leave();$('qstay').onclick=()=>shell.close()
}
// Who speaks a line: a and b are the first two champions still standing, guide is the one who was left behind.
function voice(s:S,who:string):[string,string]|null{
 const up=s.p.filter(p=>!p.dead&&!p.away),all=up.length?up:s.p
 if(who==='a'||who==='b'){const p=all[who==='b'&&all.length>1?1:0];return [heroName[p.h],heroTint[p.h]]}
 if(who==='guide')return s.tr<0?null:[heroName[s.tr],heroTint[s.tr]]
 if(who[0]==='#'){const h=Number(who.slice(1));return [heroName[h],heroTint[h]]}
 return speaker[who]||null
}
const say=(lines:Line[]|undefined)=>{if(run&&lines)run.said.push(...lines)}
function burst(x:number,y:number,col:string,count:number,speed=4){
 if(!shell.motion())count=Math.ceil(count/3)
 for(let k=0;k<count;k++){const a=Math.random()*6.28,v=speed*(.3+Math.random());view.sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,t:0,life:26+Math.random()*20,col,r:3+Math.random()*4})}
}
// Sparks thrown one way, like chips from a blow.
function chips(x:number,y:number,dir:number,col:string,count:number,speed:number){
 if(!shell.motion())count=Math.ceil(count/3)
 for(let k=0;k<count;k++){const a=(Math.random()-.5)*1.7,v=speed*(.4+Math.random());view.sparks.push({x,y,vx:Math.cos(a)*v*(dir||1),vy:Math.sin(a)*v-1.2,t:0,life:14+Math.random()*14,col,r:3+Math.random()*3})}
}
// A word over a blow. The same word in the same place is not said twice at once.
function word(x:number,y:number,text:string,col:string,size=20){
 if(view.words.some(w=>w.text===text&&w.age<420&&Math.abs(w.x-x)<110))return
 view.words.push({x,y,text,col,age:0,size})
}
const ring=(x:number,y:number,r:number,col:string)=>view.rings.push({x,y,r,col,age:0})
// Time holds its breath for a blink on the blows that matter. Only a local game can do this: online, the server keeps the clock.
const freeze=(ms:number)=>{if(run&&!run.net&&shell.motion())run.stop=Math.max(run.stop,ms)}
function blame(s:S,i:number,why:number,side:number){
 const r=run!
 if(!r.me.includes(i))return
 const [title,tip]=causes[why]||['A blow','Watch for the red mark.']
 view.blame={title:(r.me.length>1?heroName[s.p[i].h]+': ':'')+title,tip,age:0};view.sting={side,age:0}
}
function events(s:S){
 const r=run!,now=performance.now()
 for(const [n,code,a,b,e=0,g=0] of s.ev){
  if(n<=r.seen)continue
  r.seen=n
  if(code===EV.coin)cue('coin')
  else if(code===EV.hit){
   // Four kinds of blow, told apart by sound, colour and shape.
   if(e===HIT.broke){cue('weak');cue('heavy');chips(a,b,g,'#ff9ad0',14,7);ring(a,b,74,'#ff9ad0');word(a,b-76,'Interrupted!','#ffb0dc',24);freeze(70)}
   else if(e===HIT.weak){cue('weak');chips(a,b,g,'#ffd24a',10,6);ring(a,b,50,'#ffd24a');word(a,b-76,'Weak spot!','#ffd24a',22);freeze(28)}
   else if(e===HIT.heavy){cue('heavy');chips(a,b,g,'#ffb45a',11,6);ring(a,b,56,'#ffb45a');freeze(45)}
   else{cue('hit');if(a>0)chips(a,b,g,'#fff1cb',5,4)}
  }
  else if(code===EV.clank){
   cue('clank');const p=s.p[g]
   chips(a,b,p?Math.sign(p.x-a):1,'#bfe0ff',8,6);ring(a,b,30,'#bfe0ff');word(a,b-76,'Blocked','#bfe0ff')
   view.recoil[g]=now
   if(r.me.includes(g))r.nudge={k:e,left:3200}
  }
  else if(code===EV.crash){cue('kill');view.shake=Math.max(view.shake,5);burst(a,b,'#c8905a',14)}
  else if(code===EV.gem){cue('seal');burst(a,b,'#ff5a72',22,6)}
  else if(code===EV.spring)cue('dash')
  else if(code===EV.warn)cue('device')
  else if(code===EV.key){cue('seal');burst(a,b,'#ffd24a',24,6)}
  else if(code===EV.steal){cue('hurt');const p=s.p[a];if(p)burst(p.x,p.y-30,'#ffd24a',b*3,5)}
  else if(code===EV.caught){cue('fall');view.flash=1;view.shake=14;view.tide=true}
  else if(code===EV.kill){cue('kill');burst(a,b,'#b9a0ff',16);burst(a,b,'#efe8ff',8,7);ring(a,b,90,'#d8c8ff');freeze(40)}
  else if(code===EV.hurt){cue('hurt');view.shake=7;const p=s.p[a];if(p){burst(p.x,p.y-30,'#ff5a72',14,6);ring(p.x,p.y-30,60,'#ff5a72')}blame(s,a,b,e);freeze(80)}
  else if(code===EV.fall){
   cue('fall');view.flash=.9;view.shake=10;view.tide=false;blame(s,a,e,0)
   const p=s.p[a],q=s.p[b]
   r.said=[['#'+p.h,lastWords[p.h]],...(q?[['#'+q.h,farewell[q.h]] as Line]:[]),...r.said];view.line=null
  }
  else if(code===EV.shot){cue('shot');if(b)cue('note')}
  else if(code===EV.swing){cue('swing');if(b){view.swung[a]=now;cue('note');view.shake=Math.max(view.shake,3)}}
  else if(code===EV.cast){cue(b===9?'coin':'cast');const p=s.p[a];if(p&&b!==9)burst(p.x,p.y-30,b===1?'#ff8a3a':b===2?'#8dffb0':'#e6dcc0',26,7)}
  else if(code===EV.gate)cue('gate')
  else if(code===EV.lit)cue('note')
  else if(code===EV.lever)cue('device')
  else if(code===EV.block){cue('ward');const p=s.p[a];if(p){ring(p.x,p.y-28,72,'#e6dcc0');word(p.x,p.y-104,'Warded','#e6dcc0')}}
  else if(code===EV.jump)cue('jump')
  else if(code===EV.roll)cue('dash')
  else if(code===EV.say)say(talk[s.lv].at[a])
  else if(code===EV.free){cue('seal');say(talk[s.lv].free)}
  else if(code===EV.boss){cue('gate');say(s.lv===5&&s.tr<0?talk[5].free:talk[s.lv].boss)}
  else if(code===EV.shield){cue('gate');say([bellLines[0]])}
  else if(code===EV.bell){cue('bell');view.flash=1;say(bellLines.slice(1))}
  else if(code===EV.done){cue('win');say(talk[s.lv].clear)}
  else if(code===EV.fail)cue('fall')
  else if(code===EV.won){cue('win');view.flash=1;say(talk[s.lv].won)}
 }
}
export function frame(now:number,dt:number){
 const r=run
 if(!r)return
 const all=shell.masks()
 if(r.net){
  if(!auth)return
  const m=shell.open()?0:all[2]
  if(m!==sent||now-sentAt>200){sent=m;sentAt=now;send({type:'in',m})}
  // Show the server's last word, carried forward a few steps so movement stays smooth between messages.
  const s=structuredClone(auth),steps=Math.min(8,Math.floor((now-authAt)/(1000/60)))
  for(let k=0;k<steps;k++)tick(s,s.p.map((p,i)=>i===room.you?m:p.m))
  r.s=s;events(auth)
 }else{
  if(r.stop>0&&!shell.open()){
   // Keys tapped during the freeze still count on the first step after it.
   r.stop-=dt;all.forEach((m,k)=>r.held[k]=(r.held[k]||0)|m)
  }else acc=Math.min(100,acc+dt)
  while(acc>=1000/60){
   acc-=1000/60
   if(shell.open())continue
   const m=all.map((v,k)=>v|(r.held[k]||0));r.held=[]
   tick(r.s,r.me.length>1?[m[0],m[1]]:[m[2]])
  }
  events(r.s)
 }
 const s=r.s
 // The view follows the party up the mountain: it tracks the ground they last stood on, not every jump.
 const up=s.p.filter(p=>!p.dead&&!p.away),high=up.length?Math.max(up.reduce((a,p)=>a+p.sy,0)/up.length-600,Math.max(...up.map(p=>p.sy))-650):view.cy
 view.cy=s.lv!==r.lv?high:view.cy+(high-view.cy)*Math.min(1,dt*.005)
 if(s.lv!==r.lv){
  r.lv=s.lv;r.said=[];view.line=null
  view.banner={top:'Stage '+(s.lv+1)+' · '+stages[s.lv].trial,main:stages[s.lv].name,sub:stages[s.lv].about,age:0}
  say(talk[s.lv].intro);song(stages[s.lv].song)
  if(shell.dialog()==='qmap')shell.close()
 }
 if(s.stage!==r.stage){
  r.stage=s.stage
  if(s.stage===0&&['qmap','qend'].includes(shell.dialog()))shell.close()
 }
 // The camp screen opens a moment after the stage is cleared, once the last words have been said.
 if(s.stage===1&&s.st>100&&!r.said.length&&!view.line&&!shell.open())camp(s)
 if(s.stage===3&&s.st>160&&!r.said.length&&!view.line&&!shell.open())ending(s)
 // Spoken lines, one at a time.
 const sec=dt/1000
 if(view.line){view.line.age+=sec;if(view.line.age>1.5+view.line.text.length*.055)view.line=null}
 while(!view.line&&r.said.length){
  const [who,text]=r.said.shift()!,v=voice(s,who)
  if(v)view.line={name:v[0],col:v[1],text,age:0}
 }
 if(view.banner)view.banner.age+=sec
 if(view.blame)view.blame.age+=sec
 view.sting.age+=dt
 for(const list of [view.words,view.rings])for(let k=list.length-1;k>=0;k--)if((list[k].age+=dt)>(list===view.words?800:260))list.splice(k,1)
 // A short note as each foe on the screen starts to wind up, spaced out so a crowd does not turn into an alarm.
 for(const f of s.foes){
  if(!threat(f)){r.warned.delete(f.i);continue}
  if(r.warned.has(f.i))continue
  r.warned.add(f.i)
  if(f.x>s.cam&&f.x<s.cam+1280&&now-r.beep>170){r.beep=now;cue('alert')}
 }
 if(!shell.open())r.nudge.left-=dt
 view.shake=Math.max(0,view.shake-dt*.03);view.flash=Math.max(0,view.flash-dt*.002)
 for(let k=view.sparks.length-1;k>=0;k--){const p=view.sparks[k];p.x+=p.vx;p.y+=p.vy;p.vy+=.2;if(++p.t>p.life)view.sparks.splice(k,1)}
 // Hints and the stall, for whoever plays on this screen.
 const w=world(s)
 view.hint=''
 r.me.forEach((i,k)=>{
  const p=s.p[i],m=r.net?all[2]:r.me.length>1?all[k]:all[2],edge=m&~(r.prev[k]||0)
  r.prev[k]=m
  if(!p||p.dead||p.away||s.stage)return
  const key=shell.actKey(r.net?0:r.me.length>1?k:0)
  if(w.shop>0&&Math.abs(p.x-w.shop)<230&&!s.act){
   view.hint=key?'Press '+key+' to trade with Pim':'Tap Drop to trade with Pim'
   if(edge&ACT&&!shell.open())stall(i)
  }else if(w.levers.some(([lx,ly],j)=>!s.levers[j]&&Math.abs(p.x-lx)<60&&Math.abs(p.y-ly)<70))view.hint=key?'Press '+key+' to pull the lever':'Tap Drop to pull the lever'
  else if(w.runes.some((g,j)=>s.runes[j].some(v=>v===0)&&Math.abs(p.x-g.stones[0][0])<420&&s.runes[j][0]>=0))view.hint='Hit every stone before its light fades'
  else if(w.cages.some((cg,j)=>s.cages[j]>0&&Math.abs(p.x-cg.x)<320))view.hint='Break the cage to free him'
  else if(w.keys.some(([kx],j)=>!s.keys[j]&&Math.abs(p.x-kx)<420))view.hint='The key is at the top. Climb for it'
  else if(w.plates.length&&w.gates.some((g,j)=>g.need===4&&!s.gates[j]&&p.x>g.x-(280+w.plates.length*320)&&p.x<g.x))view.hint=w.plates.length>1?'Stand on every plate at the same time':'Stand on the plate to open the door'
  else if(w.targets.some((tg,j)=>!s.targets[j]&&Math.abs(p.x-tg[0])<420))view.hint='Strike every dart board'
  else if(w.ropes.some(([rx,ry],j)=>!s.ropes[j]&&Math.abs(p.x-rx)<70&&Math.abs(p.y-ry)<70))view.hint=key?'Press '+key+' to throw the rope across':'Tap Drop to throw the rope across'
  else if(w.ropes.some(([rx],j)=>!s.ropes[j]&&p.x>rx-110&&p.x<rx+130))view.hint='Too wide to jump. Climb to the post'
  else if(w.chase&&s.tide<w.tideEnd)view.hint='Run. The Tide is behind you'
  else if(w.crates.some(([cx,cy],j)=>s.crates[j]>0&&Math.abs(p.x-cx)<200&&Math.abs(p.y-cy)<90))view.hint='Break the barricade'
  else if(w.wells.some(([wx,wy])=>Math.abs(p.x-wx)<170&&Math.abs(p.y-wy)<20))view.hint='A well. Drop in to see what lies under the road'
 })
 // Advice about the nearest foe: at once when its guard turned a blow, and for the first few seconds spent near each kind.
 const own=s.p[r.me[0]]
 if(r.nudge.left>0&&r.nudge.k>=0)view.hint=foeTips[r.nudge.k]
 else if(!view.hint&&own&&!own.dead&&!s.stage){
  const near=s.foes.filter(f=>f.hp>0&&Math.abs(f.x-own.x)<460&&(r.tips[f.k]||0)<9000).sort((x,y)=>Math.abs(x.x-own.x)-Math.abs(y.x-own.x))[0]
  if(near){view.hint=foeTips[near.k];if(!view.line&&!shell.open())r.tips[near.k]=(r.tips[near.k]||0)+dt}
 }
 const c=shell.canvas.getContext('2d')!
 drawQuest(c,s,view,now)
 const sec2=Math.floor(s.total/60)
 shell.stat(String(Math.floor(sec2/60)).padStart(2,'0')+':'+String(sec2%60).padStart(2,'0')+'  ·  Foes '+s.p.reduce((a,p)=>a+p.kills,0)+'  ·  Coins '+(s.p[r.me[0]]?.coins??0))
}
// ---- the trader's stall: the same screen on every stage ------------------------------------------------------
function stall(i:number){
 const r=run!
 // The screen itself is drawn by shop.ts. It asks for the state again on every repaint and buys through here:
 // an online game sends the order to the server, a local game applies it at once.
 openStall({shell,i,name:r.names[i]||'',net:r.net,state:()=>run===r?r.s:null,buy:k=>{
  if(r.net)send({type:'buy',k})
  else{buy(r.s,i,goods[k]);events(r.s)}
 }})
}
// ---- the camp between stages: the road map and what happened on this stage ----------------------------------
// The road map: eight stations up the mountain, each a medallion in the colour of its own country with a sign and a short name.
// Cleared stations are ringed in gold and ticked, the one ahead pulses and carries the party's colours, the rest wait in the dark.
function road(done:number,at:number,tints:string[]){
 const pts=[[64,270],[160,238],[252,258],[340,204],[432,224],[514,160],[592,180],[650,92]]
 const line=(list:number[][])=>list.map((v,k)=>(k?'L':'M')+v[0]+' '+v[1]).join('')
 const stars=[[40,40],[210,28],[300,70],[396,36],[470,84],[560,30],[700,60],[150,96],[30,130]].map(([x,y],k)=>'<rect x="'+x+'" y="'+y+'" width="'+(k%3?2:3)+'" height="'+(k%3?2:3)+'" fill="#ffe9b8" opacity="'+(.4+k%3*.2)+'"/>').join('')
 return '<svg class="qmap" viewBox="0 0 720 330" role="img" aria-label="The road up Mount Hollowhorn. '+done+' of '+STAGES+' stations cleared."><defs><linearGradient id="qsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141f52"/><stop offset="1" stop-color="#050a1c"/></linearGradient></defs>'+
  '<rect width="720" height="330" fill="url(#qsky)"/>'+stars+'<circle cx="104" cy="58" r="24" fill="#ffe9b8"/><circle cx="114" cy="50" r="22" fill="#131d4e"/>'+
  '<path d="M0 330L120 214 228 252 380 150 498 196 650 28 720 110V330Z" fill="#0e1738"/><path d="M650 28L628 62 644 56 652 70 662 54 676 64Z" fill="#dfe9ff" opacity=".85"/>'+
  '<path d="M0 330L88 286 206 304 330 246 430 268 520 204 602 222 664 118 720 176V330Z" fill="#172350"/>'+
  '<path d="'+line(pts)+'" fill="none" stroke="#050a1c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<path d="'+line(pts)+'" fill="none" stroke="#6a7a9c" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<path d="'+line(pts.slice(0,at+1))+'" fill="none" stroke="#ffd98a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'+
  pts.map(([x,y],k)=>{
   const st=stages[k],[short,sign]=stations[k],hue=st.rock[1],cleared=k<done,now=k===at&&!cleared||k===at&&done>=STAGES
   return '<g class="st '+(cleared?'done':now?'here':'far')+'" transform="translate('+x+' '+y+')"><title>Stage '+(k+1)+' · '+st.name+' · '+st.trial+'</title>'+
    (now?'<circle class="now" r="28" fill="none" stroke="#9bf7f3" stroke-width="2.5"/>':'')+
    '<circle r="22" fill="#050a1c"/><circle class="disc" r="18.5" fill="'+hue+'"/><circle r="18.5" fill="none" stroke="#050a1c" stroke-opacity=".35" stroke-width="5"/>'+
    '<path class="sign" d="'+sign+'" transform="translate(-10.8 -10.8) scale(.9)" fill="none" stroke="#0a0f24" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<circle r="22" fill="none" stroke="'+(cleared?'#ffd98a':now?'#9bf7f3':'#5a6a8a')+'" stroke-width="2.5"/>'+
    (cleared?'<circle cx="16" cy="-16" r="7.5" fill="#ffd98a" stroke="#050a1c" stroke-width="2"/><path d="M12.4 -16l2.6 2.8L19.6 -19" fill="none" stroke="#2f1a12" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>':'')+
    // Whoever is in the party stands at the station ahead, in their own colours.
    (now?tints.map((col,n)=>'<circle cx="'+((n-(tints.length-1)/2)*13)+'" cy="-36" r="5.5" fill="'+col+'" stroke="#050a1c" stroke-width="2"/>').join(''):'')+
    '<text class="nm" y="40" text-anchor="middle">'+short+'</text></g>'
  }).join('')+'</svg>'
}
function camp(s:S){
 const r=run!,next=s.lv+1,host=!r.net||room.you===0,st=stages[s.lv],to=stages[next]
 const fallen=s.p.filter(p=>p.dead).map(p=>heroName[p.h])
 if(!r.net){const copy=structuredClone(s);advance(copy);shell.save('quest'+r.me.length,pack(copy))}
 shell.modal('qmap','<small>Camp · stage '+(s.lv+1)+' cleared</small><h2>The Road to Hollowhorn</h2>'+road(next,next,s.p.map(p=>heroTint[p.h]))+
  '<div class="qsum"><div><small style="color:'+st.rock[1]+'">'+stations[s.lv][0]+' · cleared</small><h3>'+st.name+'</h3><dl><dt>Time</dt><dd>'+Math.floor(s.t/3600)+' min '+Math.floor(s.t/60)%60+' s</dd><dt>Foes beaten</dt><dd>'+s.slain+'</dd><dt>Coins found</dt><dd>'+s.got+'</dd><dt>Old Tobin</dt><dd>'+(s.saved?'Freed':s.lv<2?'Not met yet':'Still caged')+'</dd></dl>'+
  '<p>'+(fallen.length?fallen.join(' and ')+' fell here. At camp '+(fallen.length>1?'they stand':'they stand')+' again with three hearts.':'Nobody fell. Everyone rests and gains a heart.')+'</p></div>'+
  '<div><small style="color:'+to.rock[1]+'">Next · '+stations[next][0]+' · '+to.trial+'</small><h3>'+to.name+'</h3><p>'+to.about+'</p><p class="qnote">This camp is your checkpoint.</p></div></div>'+
  (host?shell.btn('qnext','Climb on'):'<p class="qnote">Waiting for the host to climb on.</p>')+shell.btn('qhome',r.net?'Leave party':'Save and leave','local'),'wide')
 if(host)$('qnext').onclick=()=>{if(r.net)send({type:'next'});else{advance(r.s);shell.close()}}
 $('qhome').onclick=()=>leave()
}
function ending(s:S){
 const r=run!
 if(!r.net)shell.save('quest'+r.me.length,'')
 shell.modal('qend','<small>The Crown of Hollowhorn</small><h2>The princess is free</h2>'+road(STAGES,STAGES-1,s.p.map(p=>heroTint[p.h]))+
  '<p>Morrath is gone and the mountain is quiet. Glacier walks home with the ones who came for her.</p>'+
  '<div class="qsum"><div><dl><dt>Time on the road</dt><dd>'+Math.floor(s.total/3600)+' min</dd><dt>Old Tobin</dt><dd>'+(s.saved?'Freed, and he rang the bell':'')+'</dd><dt>Times a champion fell</dt><dd>'+s.falls+'</dd></dl></div>'+
  '<div><dl>'+s.p.map((p,i)=>'<dt style="color:'+heroTint[p.h]+'">'+(r.names[i]||heroName[p.h])+'</dt><dd>'+p.kills+' foes</dd>').join('')+'</dl></div></div>'+shell.btn('qhome','Back to the valley'),'wide')
 $('qhome').onclick=()=>leave()
}

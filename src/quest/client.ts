// Story mode on the page: choosing champions, the online lobby, play, the trader's stall, the road map and the ending.
// The rules live in sim.ts. A local game steps them here; an online game shows what the server sends.
import {create,tick,advance,buy,blocked,price,purse,pack,unpack,world,threat,danger,prologue,EV,HIT,ACT,ATK,DOME,HEARTS,STAGES,type S} from './sim.ts'
import {inDark} from './world.ts'
import {beats} from './film.ts'
import {drawQuest,loadQuestArt,heightOf,type View} from './draw.ts'
import {add,spray,step,weather,room as space} from './fx.ts'
import {stages,stations,talk,goods,heroName,heroTint,heroWho,kits,skills,spellName,speaker,lastWords,farewell,bellLines,pimHello,foeTips,causes,type Line} from './story.ts'
import {sfx,song,type Sfx} from '../audio.ts'
import {portrait,stagePortrait} from '../ui/characters.ts'
import {openStall} from './shop.ts'
import {atlas} from './atlas.ts'
export type Shell={
 modal:(type:string,html:string,cls?:string)=>void,close:()=>void,open:()=>boolean,dialog:()=>string,toast:(text:string)=>void,
 btn:(id:string,label:string,cls?:string)=>string,read:(k:string)=>string|null,save:(k:string,v:string)=>void,
 masks:()=>number[],show:(chapter:string,title:string,players:number)=>void,stat:(text:string)=>void,home:(message?:string)=>void,
 actKey:(i:number)=>string,skillKey:(i:number)=>string,motion:()=>boolean,canvas:HTMLCanvasElement
}
let shell:Shell
// A click or a tap on the picture while the opening scene is showing: the leader of the party clicks the scene on.
let tap=0
export function setup(v:Shell){
 shell=v
 v.canvas.addEventListener('pointerdown',()=>{if(run?.s.scene&&(!run.net||room.you===0)&&!shell.open())tap=run.net?6:3})
}
const $=(id:string)=>document.getElementById(id)!
type Seat={name:string,pick:number,ready:boolean,on:boolean}
type Run={s:S,net:boolean,me:number[],names:string[],seen:number,stage:number,lv:number,said:Line[],prev:number[],
 // stop is a short freeze after a telling blow and held the keys pressed during it. warned are foes already heard winding up,
 // tips how long each kind's advice has been shown, nudge the kind whose guard just turned a blow.
 stop:number,held:number[],warned:Set<number>,beep:number,tips:number[],nudge:{k:number,left:number},
 // known are foes already seen arriving. hopped and skilled turn true once this player has used the second jump and the ability, so their hints stop.
 known:Set<number>,hopped:boolean,skilled:boolean}
let run:Run|null=null,socket:WebSocket|null=null,room={id:'',token:'',you:0,seats:[] as Seat[],playing:false,lv:0},auth:S|null=null,authAt=0,acc=0,sent=-1,sentAt=0,retries=0
const view:View={sparks:[],line:null,banner:null,hint:'',me:[],names:[],shake:0,flash:0,cy:0,words:[],rings:[],blame:null,sting:{side:0,age:9999},swung:[],recoil:[],tide:false,keys:[],height:0,dawn:0,use:'',lead:true,sprung:[],gone:[]}
// Where each champion last had their feet down, so the view follows the climb and not every jump.
let foot:number[]=[]
const R=Math.random
export const active=()=>!!run||!!socket
const cue=(name:string)=>sfx(name as Sfx)

// ---- choosing champions -------------------------------------------------------------------------------------
const faces=(row:number,chosen:number,taken:number[])=>'<div class="qpick">'+heroName.map((name,h)=>
 '<button class="qhero" data-row="'+row+'" data-h="'+h+'" aria-pressed="'+(chosen===h)+'" '+(taken.includes(h)&&chosen!==h?'disabled':'')+' title="'+skills[h].name+': '+skills[h].text+'" style="--element:'+heroTint[h]+'">'+stagePortrait(...heroWho[h])+'<b>'+name+'</b><i>'+kits[h].weapon+'</i><i class="qsk">'+skills[h].name+'</i></button>').join('')+
 '<button class="qhero lost" disabled style="--element:#9fb4cc">'+portrait(1,2)+'<b>Glacier</b><i>Taken by the Rens</i></button></div>'
const pitch='<p class="qlead">The Rens have taken Princess Glacier up Mount Hollowhorn. Climb eight stages, each with its own trial, and bring her home.</p>'
// What a chosen champion brings besides the weapon: the ability that is theirs alone.
const gift=(h:number)=>'<p class="qskill" style="--element:'+skills[h].col+'"><b>'+skills[h].name+'</b> '+skills[h].text+' Ready again after '+Math.round(skills[h].cd/60)+' seconds.</p>'
// ---- choosing a stage ---------------------------------------------------------------------------------------
// A climb can start on any of the eight stages. The ones cleared on this device are kept as bits and carry a gold tick.
const cleared=()=>Number(shell.read('qdone'))|0
const clear=(lv:number)=>shell.save('qdone',String(cleared()|1<<lv))
const stageRow=(chosen:number)=>'<div class="qstages" role="group" aria-label="Stage to start on">'+stages.map((st,k)=>
 '<button class="qstage'+(cleared()>>k&1?' done':'')+'" data-lv="'+k+'" aria-pressed="'+(k===chosen)+'" aria-label="Stage '+(k+1)+', '+st.name+(cleared()>>k&1?', cleared':'')+'" title="Stage '+(k+1)+' · '+st.name+' · '+st.trial+'" style="--element:'+st.rock[1]+'">'+
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="'+stations[k][1]+'" transform="translate(3.4 3.4) scale(.72)"/></svg><b>'+(k+1)+'</b><i>'+stations[k][0]+'</i></button>').join('')+'</div>'
// What the chosen stage is, and what a party that starts above the valley carries.
const stageNote=(lv:number,who='You start')=>'<p class="qstart" style="--element:'+stages[lv].rock[1]+'"><b>Stage '+(lv+1)+' · '+stages[lv].name+'</b> '+stages[lv].about+(lv?' '+who+' with '+purse(lv)+' coins for Pim’s stall.':'')+'</p>'
const goLabel=(lv:number)=>lv?'Begin at stage '+(lv+1)+' · '+stations[lv][0]:'Begin the climb'
export function openLocal(players:number){
 const picks=[Number(shell.read('qpick0')??0)%5,Number(shell.read('qpick1')??3)%5].slice(0,players)
 if(players>1&&picks[0]===picks[1])picks[1]=(picks[0]+1)%5
 const saved=unpack(shell.read('quest'+players)||'')
 // For testing a stage on its own: add ?stage=7 to the address to start a new climb there.
 const asked=Number(new URLSearchParams(location.search).get('stage'))
 let first=asked>=1&&asked<=STAGES?asked-1:0
 // A climb saved before stages could be chosen was climbed in order: everything below it was cleared.
 if(shell.read('qdone')===null&&saved)shell.save('qdone',String(cleared()|(1<<saved.lv)-1))
 const paint=(focus='')=>{
  shell.modal('qlocal','<small>Story mode · '+(players>1?'Same keyboard':'Single player')+'</small><h2>The Road to Hollowhorn</h2>'+pitch+
   picks.map((h,i)=>'<h3 class="qwho" style="color:'+heroTint[h]+'">'+(players>1?'Player '+(i+1)+' · ':'')+heroName[h]+' <em>'+kits[h].hint+'</em></h3>'+gift(h)+faces(i,h,picks)).join('')+
   '<h3 class="qwho qfrom">Start at</h3>'+stageRow(first)+stageNote(first)+
   '<p class="qnote">Five hearts each. Coins are shared. Everyone can jump a second time in the air. '+(players<5?'One champion you leave behind will cross your path.':'')+(saved&&saved.lv>0?' A new climb takes the place of your saved one at its first camp.':'')+'</p>'+
   shell.btn('qgo',goLabel(first))+(saved&&saved.lv>0?shell.btn('qresume','Continue from stage '+(saved.lv+1)+' · '+stages[saved.lv].name,'action'):'')+shell.btn('qcancel','Cancel','local'),'wide')
  document.querySelectorAll<HTMLButtonElement>('.qhero[data-h]').forEach(b=>b.onclick=()=>{picks[Number(b.dataset.row)]=Number(b.dataset.h);paint('.qhero[data-row="'+b.dataset.row+'"][aria-pressed=true]')})
  document.querySelectorAll<HTMLButtonElement>('.qstage').forEach(b=>b.onclick=()=>{first=Number(b.dataset.lv);paint('.qstage[aria-pressed=true]')})
  // The screen is drawn again after every choice: put the focus back on what was chosen.
  if(focus)document.querySelector<HTMLElement>(focus)?.focus()
  $('qcancel').onclick=()=>shell.home()
  $('qgo').onclick=()=>{
   picks.forEach((h,i)=>shell.save('qpick'+i,String(h)))
   const s=create(picks,crypto.getRandomValues(new Uint32Array(1))[0],first)
   // A climb from the valley opens with the scene of the night she was taken, and then Morrath carrying her off up the road.
   // ?stage= in the address is for testing and goes straight to play.
   if(!first&&!asked)prologue(s)
   begin(s,false,picks.map((_,i)=>i),[])
  }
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
   room.seats=msg.seats;room.playing=msg.playing;room.lv=msg.lv|0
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
let picked=false
function lobby(){
 const me=room.seats[room.you],host=room.you===0,taken=room.seats.map(q=>q.pick)
 const link=location.origin+location.pathname+'#story-'+room.id
 const ready=room.seats.every(q=>q.ready&&q.pick>=0)
 shell.modal('qlobby','<small>Story mode · party of '+room.seats.length+'</small><h2>Gather your party</h2><p>Up to five can climb. Share this code: <b class="code">'+room.id+'</b></p>'+
  '<button class="edit" id="qlink">Copy invite link</button>'+
  '<ul class="qseats">'+room.seats.map((q,i)=>'<li style="--element:'+(q.pick>=0?heroTint[q.pick]:'#8fa6c2')+'">'+(q.pick>=0?portrait(...heroWho[q.pick]):'<i class="portrait empty"></i>')+'<b>'+esc(q.name)+(i===room.you?' (you)':'')+'</b><span>'+(q.pick>=0?heroName[q.pick]+' · '+kits[q.pick].weapon:'Choosing…')+'</span><em>'+(!q.on?'Away':q.ready?'Ready':'Not ready')+'</em></li>').join('')+'</ul>'+
  (me.pick>=0?gift(me.pick):'')+faces(0,me.pick,taken)+
  // The host chooses where the party starts. Everyone else sees the choice.
  (host?'<h3 class="qwho qfrom">Start at</h3>'+stageRow(room.lv)+stageNote(room.lv,'Everyone starts'):room.lv?stageNote(room.lv,'Everyone starts'):'')+
  '<p class="qnote">More climbers bring more Rens. Coins are shared, so nobody is left poor.'+(room.seats.length<5?' One champion nobody chooses will cross your path.':'')+'</p>'+
  shell.btn('qready',me.ready?'Not ready':'Ready','action'+(me.ready?'':' gold'))+(host?shell.btn('qgo',goLabel(room.lv),'action'+(ready?' gold':'')):'<p class="qnote">The host begins the climb when everyone is ready.</p>')+shell.btn('qcancel','Leave party','local'),'wide')
 document.querySelectorAll<HTMLButtonElement>('.qhero[data-h]').forEach(b=>b.onclick=()=>send({type:'pick',h:Number(b.dataset.h)}))
 document.querySelectorAll<HTMLButtonElement>('.qstage').forEach(b=>b.onclick=()=>{picked=true;send({type:'stage',lv:Number(b.dataset.lv)})})
 // The lobby is drawn again when the server answers: the host's focus goes back to the stage they chose.
 if(picked){picked=false;document.querySelector<HTMLElement>('.qstage[aria-pressed=true]')?.focus()}
 $('qlink').onclick=async()=>{try{await navigator.clipboard.writeText(link);shell.toast('Invite link copied.')}catch{shell.toast(link)}}
 $('qready').onclick=()=>{if(me.pick<0)shell.toast('Choose a champion first.');else send({type:'ready'})}
 $('qcancel').onclick=()=>leave()
 if(host){($('qgo') as HTMLButtonElement).disabled=!ready;$('qgo').onclick=()=>send({type:'start'})}
}
const esc=(v:string)=>v.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]!))
// ---- play ---------------------------------------------------------------------------------------------------
function begin(s:S,net:boolean,me:number[],names:string[]){
 loadQuestArt()
 run={s,net,me,names,seen:net?s.evn:0,stage:-1,lv:-1,said:[],prev:[],stop:0,held:[],warned:new Set(),beep:0,tips:[],nudge:{k:-1,left:0},known:new Set(),hopped:false,skilled:false}
 view.words=[];view.rings=[];view.blame=null;view.sting={side:0,age:9999};view.swung=[];view.recoil=[];view.tide=false;view.sprung=[];view.gone=[];view.sparks=[];view.line=null;view.me=me;view.names=names;foot=[];acc=0;sent=-1
 shell.close();shell.show('Story mode','The Road to Hollowhorn',net?1:me.length)
 // The same ?stage= address used for testing also lets a test look at the running game.
 if(/[?&](stage|probe)\b/.test(location.search))Object.assign(window,{questState:()=>run?.s,questWorld:()=>run&&world(run.s)})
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
// Fewer fly when the screen is already busy, so a crowd stays readable.
function burst(x:number,y:number,col:string,count:number,speed=4){
 count=Math.ceil(count*space(view)*(shell.motion()?1:.34))
 for(let k=0;k<count;k++){const a=R()*6.28,v=speed*(.3+R());add(view,{x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,t:0,life:26+R()*20,col,r:3+R()*4})}
}
// Sparks thrown one way, like chips from a blow.
function chips(x:number,y:number,dir:number,col:string,count:number,speed:number){
 count=Math.ceil(count*space(view)*(shell.motion()?1:.34))
 for(let k=0;k<count;k++){const a=(R()-.5)*1.7,v=speed*(.4+R());add(view,{x,y,vx:Math.cos(a)*v*(dir||1),vy:Math.sin(a)*v-1.2,t:0,life:14+R()*14,col,r:3+R()*3})}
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
  if(code===EV.coin){cue('coin');if(a||b)spray(view,a,b,{n:5,col:['#ffd24a','#fff6c8'],v:2.6,life:20,r:3,k:1,g:.03},shell.motion())}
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
  else if(code===EV.spring){cue('boing');view.sprung[b]=now;const p=s.p[a];if(p)spray(view,p.x,p.y,{n:10,col:['#fff1cb','#e0483e'],v:4,dir:-1.57,wide:1.6,life:24,r:3.4,back:true},shell.motion())}
  else if(code===EV.push){cue('scrape');spray(view,a,b,{n:5,col:['#c9b79a','#8f8b80'],v:1.6,dir:-1.57,wide:2.6,life:22,r:3.6,back:true,g:.02},shell.motion())}
  else if(code===EV.warn)cue('device')
  else if(code===EV.key){cue('seal');burst(a,b,'#ffd24a',24,6)}
  else if(code===EV.steal){cue('hurt');const p=s.p[a];if(p)burst(p.x,p.y-30,'#ffd24a',b*3,5)}
  else if(code===EV.caught){cue('fall');view.flash=1;view.shake=14;view.tide=true}
  else if(code===EV.kill){
   view.gone.push({k:e,x:a,y:b,dir:g||1,age:0})
   // Morrath does not just fall: the first light takes him, and he burns.
   if(e===8){view.flash=1;spray(view,a,b,{n:60,col:['#ff8a3a','#ffd24a','#fff6c8'],v:9,life:70,r:6,k:1,g:-.05},shell.motion());spray(view,a,b+60,{n:40,col:['#ff5a2a','#ffb347'],v:6,dir:-1.57,wide:1.6,life:90,r:7,k:1,g:-.06},shell.motion())}
   cue('kill');burst(a,b,'#b9a0ff',16);burst(a,b,'#efe8ff',8,7);ring(a,b,90,'#d8c8ff');freeze(40)}
  else if(code===EV.hurt){cue('hurt');view.shake=7;const p=s.p[a];if(p){burst(p.x,p.y-30,'#ff5a72',14,6);ring(p.x,p.y-30,60,'#ff5a72')}blame(s,a,b,e);freeze(80)}
  else if(code===EV.fall){
   cue('fall');view.flash=.9;view.shake=10;view.tide=false;blame(s,a,e,0)
   const p=s.p[a],q=s.p[b]
   r.said=[['#'+p.h,lastWords[p.h]],...(q?[['#'+q.h,farewell[q.h]] as Line]:[]),...r.said];view.line=null
  }
  else if(code===EV.shot){cue('shot');if(b)cue('note')}
  else if(code===EV.swing){cue('swing');if(b){view.swung[a]=now;cue('note');view.shake=Math.max(view.shake,3)}}
  else if(code===EV.cast){cue(b===9?'coin':'cast');const p=s.p[a];if(p&&b!==9)burst(p.x,p.y-30,b===1?'#ff8a3a':b===2?'#8dffb0':'#e6dcc0',26,7)}
  else if(code===EV.gate){cue('gate');const g=world(s).gates[a];if(g)spray(view,g.x+20,g.y1-8,{n:18,col:['#c8905a','#ffd98a'],v:3.4,dir:-1.57,wide:2.8,life:34,back:true},shell.motion())}
  else if(code===EV.lit)cue('note')
  else if(code===EV.lever)cue('device')
  else if(code===EV.block){cue('ward');const p=s.p[a];if(p){ring(p.x,p.y-28,72,b?'#fff1b8':'#e6dcc0');word(p.x,p.y-104,b?'Shielded':'Warded',b?'#ffd166':'#e6dcc0')}}
  else if(code===EV.jump){
   cue('jump');const p=s.p[a]
   // The second jump kicks off a ring of light in the champion's colour.
   if(b&&p){ring(p.x,p.y,34,heroTint[p.h]);spray(view,p.x,p.y,{n:10,col:[heroTint[p.h],'#ffffff'],v:3.2,dir:1.57,wide:2.6,life:22,r:3.4,k:1,g:.03,back:true},shell.motion());if(r.me.includes(a))r.hopped=true}
  }
  else if(code===EV.skill){
   const p=s.p[a],sk=skills[b],on=shell.motion()
   if(r.me.includes(a))r.skilled=true
   if(!p)continue
   cue(b===0?'dash':b===2?'ward':'cast');word(p.x,p.y-116,sk.name,sk.col,22)
   if(b===0)spray(view,p.x,p.y-30,{n:14,col:['#ff8a3a','#ffd24a'],v:5,dir:p.f>0?3.14:0,wide:1.4,life:24,r:5,k:1,g:-.04},on)
   else if(b===1){view.shake=Math.max(view.shake,9);ring(p.x,p.y,250,'#ff8a5a');ring(p.x,p.y,140,'#ffd98a');spray(view,p.x,p.y,{n:28,col:[stages[s.lv].rock[1],'#c8905a','#ffd98a'],v:7,dir:-1.57,wide:2.6,life:36,r:5},on);freeze(60)}
   else if(b===2){ring(p.x,p.y-12,DOME,'#fff1b8');spray(view,p.x,p.y-12,{n:18,col:['#fff1b8','#ffd166'],v:5,life:30,r:3,k:1,g:0},on)}
   else if(b===3){view.flash=Math.max(view.flash,.22);ring(p.x,p.y-30,340,'#9ff6ff');ring(p.x,p.y-30,190,'#dffcff');spray(view,p.x,p.y-30,{n:30,col:['#dffcff','#9ff6ff'],v:8,life:44,r:4,k:3,g:.02},on)}
   else{ring(p.x,p.y-30,380,'#7fb2ff');ring(p.x+p.f*74,p.y-30,90,'#dfe9ff');spray(view,p.x+p.f*74,p.y-30,{n:26,col:['#7fb2ff','#dfe9ff'],v:7,life:26,r:2.4,k:2,g:0},on)}
  }
  else if(code===EV.horde){cue('gate');cue('alert');view.shake=Math.max(view.shake,6);view.banner={top:'Stage '+(s.lv+1)+' · hold your ground',main:'The horde',sub:'They come in a crowd. This is what your ability is for.',age:0}}
  else if(code===EV.roll)cue('dash')
  // The scene that opens a climb: a sound as each beat begins, and one for every click that does something.
  else if(code===EV.beat)cue(beats[a]?.on||'note')
  else if(code===EV.click)cue(b===1?'dash':b===2?'hurt':beats[a]?.hit||'note')
  else if(code===EV.say)say(talk[s.lv].at[a]?.map(([who,text])=>[who==='lead'?'#'+b:who,text] as Line))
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
  // A click or a tap on the scene counts as the leader's attack key, held just long enough for the server to see it.
  const m=(shell.open()?0:all[2])|(tap>0&&r.s.scene?(tap--,ATK):0)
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
   if(tap>0&&r.s.scene){tap--;m[0]|=ATK;m[2]|=ATK}
   tick(r.s,r.me.length>1?[m[0],m[1]]:[m[2]])
  }
  events(r.s)
 }
 const s=r.s
 // The view follows the party up the mountain: it tracks the ground they last stood on, not every jump.
 const up=s.p.filter(p=>!p.dead&&!p.away)
 // It follows where feet last touched down, and a long rise or fall once it runs past a jump's worth.
 s.p.forEach((p,k)=>{if(p.g||foot[k]===undefined||s.lv!==r.lv)foot[k]=p.y;else foot[k]=Math.max(p.y-60,Math.min(p.y+250,foot[k]))})
 const ys=up.map(p=>foot[s.p.indexOf(p)]),high=ys.length?(Math.min(...ys)+Math.max(...ys))/2-470:view.cy
 view.cy=s.lv!==r.lv?high:view.cy+(high-view.cy)*Math.min(1,dt*.006)
 view.keys=r.me.map((_,k)=>shell.skillKey(r.net?0:r.me.length>1?k:0))
 view.height=heightOf(s.lv,ys.length?ys.reduce((a,y)=>a+y,0)/ys.length:view.cy+470)
 if(s.scene||s.intro>0){
  // The opening is playing: first the scene, then Morrath on the road. The stage has not begun.
  if(r.lv!==-2){r.lv=-2;song('cistern')}
  view.lead=!r.net||room.you===0;view.use=shell.actKey(0)
  view.hint='';view.line=null;view.banner=null
  drawQuest(shell.canvas.getContext('2d')!,s,view,now);shell.stat(s.scene?'The night she was taken':'The Quiet Road');return
 }
 if(s.lv!==r.lv){
  r.lv=s.lv;r.said=[];view.line=null;r.known=new Set(s.foes.map(f=>f.i));view.sparks=[]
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
 for(let k=view.gone.length-1;k>=0;k--)if((view.gone[k].age+=dt)>380)view.gone.splice(k,1)
 for(const list of [view.words,view.rings])for(let k=list.length-1;k>=0;k--)if((list[k].age+=dt)>(list===view.words?800:260))list.splice(k,1)
 // A short note as each foe on the screen starts to wind up, spaced out so a crowd does not turn into an alarm.
 for(const f of s.foes){
  if(!threat(f)){r.warned.delete(f.i);continue}
  if(r.warned.has(f.i))continue
  r.warned.add(f.i)
  if(f.x>s.cam&&f.x<s.cam+1280&&f.y>view.cy-80&&f.y<view.cy+800&&now-r.beep>170){r.beep=now;cue('alert')}
 }
 if(!shell.open())r.nudge.left-=dt
 view.shake=Math.max(0,view.shake-dt*.03);view.flash=Math.max(0,view.flash-dt*.002)
 step(view,dt)
 const w=world(s),seen=(x:number,y:number)=>x>s.cam-40&&x<s.cam+1320&&y>view.cy-40&&y<view.cy+760
 for(const f of s.foes)if(!r.known.has(f.i)){
  // Each arrival comes out of a puff of shadow.
  r.known.add(f.i)
  if(seen(f.x,f.y))spray(view,f.x,f.y,{n:9,col:['#1a1030','#7a5cff'],v:2.2,life:30,r:6,back:true,g:-.03},shell.motion())
 }
 if(shell.motion()&&!shell.open()&&!s.stage){
  // The weather of the stage, thinner while there is a crowd to read, and the small trails that things in motion leave.
  weather(view,s.lv,s.cam,view.cy,dt,Math.max(.2,1-s.foes.filter(f=>seen(f.x,f.y)).length/9))
  for(const p of up){
   if(p.roll>0&&R()<.6)spray(view,p.x-p.f*10,p.y-6,{n:1,col:'#c9d3e6',v:1.2,life:16,r:4,back:true,g:-.02})
   // In the dark a champion of fire burns a little brighter: sparks lift off them as they go.
   if(heroWho[p.h][0]===0&&R()<.45&&inDark(w,p.x,p.y))add(view,{x:p.x+(R()-.5)*28,y:p.y-18-R()*44,vx:(R()-.5)*.7,vy:-.9-R(),t:0,life:24+R()*18,col:R()<.5?'#ff8a3a':'#ffd24a',r:2.6,k:1,g:-.02})
   if(p.h===0&&p.abt>0)spray(view,p.x-p.f*16,p.y-30,{n:3,col:['#ff8a3a','#ffd24a','#ff5a2a'],v:2.4,dir:p.f>0?3.14:0,wide:1.2,life:22,r:5,k:1,g:-.05})
   if(p.h===2&&p.abt>0&&R()<.4){const a=R()*6.28;add(view,{x:p.x+Math.cos(a)*DOME,y:p.y-12+Math.sin(a)*DOME,vx:0,vy:-.5,t:0,life:40,col:'#fff1b8',r:2.4,k:1,g:0,a:.8})}
   if(p.whirl>0&&R()<.3){const a=R()*6.28;add(view,{x:p.x+Math.cos(a)*116,y:p.y-30+Math.sin(a)*116,vx:0,vy:0,t:0,life:14,col:'#dfe9ff',r:2.4,k:1,g:0})}
  }
  for(const f of s.foes)if(f.z>0&&R()<.2&&seen(f.x,f.y))add(view,{x:f.x+(R()-.5)*56,y:f.y-16+(R()-.5)*56,vx:0,vy:.4,t:0,life:30,col:'#dffcff',r:3,k:3,g:0})
  if(seen(w.exit,w.exitY)&&R()<.3)add(view,{x:w.exit+(R()-.5)*18,y:w.exitY-24,vx:(R()-.5)*.8,vy:-1.4-R(),t:0,life:50+R()*30,col:R()<.5?'#ff8a3a':'#ffe27a',r:2.2,k:1,g:-.01,back:true})
  if(w.shop!==-1&&seen(w.shop,w.shopY)&&R()<.07)add(view,{x:w.shop+100,y:w.shopY-120,vx:(R()-.5)*.4,vy:-.5,t:0,life:70,col:'#ffd98a',r:2,k:1,g:0,back:true,a:.8})
  w.keys.forEach(([kx,ky],j)=>{if(!s.keys[j]&&seen(kx,ky)&&R()<.2)add(view,{x:kx+(R()-.5)*44,y:ky+(R()-.5)*30,vx:0,vy:-.4,t:0,life:26,col:'#fff6c8',r:2.2,k:1,g:0})})
  w.gems.forEach(([gx,gy],j)=>{if(!s.gems[j]&&seen(gx,gy)&&R()<.1)add(view,{x:gx+(R()-.5)*36,y:gy+(R()-.5)*30,vx:0,vy:-.5,t:0,life:30,col:'#ff9ab0',r:2.2,k:1,g:0})})
  for(const [fx,fy] of s.fires)if(R()<.3&&seen(fx,fy))add(view,{x:fx+(R()-.5)*40,y:fy-10,vx:(R()-.5)*.8,vy:-1.6-R(),t:0,life:34,col:'#ffb05a',r:2,k:1,g:-.01})
 }
 // Hints and the stall, for whoever plays on this screen.
 view.hint=''
 r.me.forEach((i,k)=>{
  const p=s.p[i],m=r.net?all[2]:r.me.length>1?all[k]:all[2],edge=m&~(r.prev[k]||0)
  r.prev[k]=m
  if(!p||p.dead||p.away||s.stage)return
  const key=shell.actKey(r.net?0:r.me.length>1?k:0)
  // Things on another shelf of the mountain are not near, however close they are from side to side.
  const by=(x:number,y:number,rx:number,ry=260)=>Math.abs(p.x-x)<rx&&Math.abs(p.y-y)<ry
  if(w.shop!==-1&&by(w.shop,w.shopY,230,220)&&!s.act){
   view.hint=key?'Press '+key+' to trade with Pim':'Tap Drop to trade with Pim'
   if(edge&ACT&&!shell.open())stall(i)
  }else if(w.blocks.some((b,j)=>Math.abs(p.y-b[1])<8&&p.x>s.blocks[j]-80&&p.x<s.blocks[j]+b[2]+80))view.hint='Walk into the stone to push it. '+(key?'Hold '+key:'Hold Drop')+' and walk away to pull it'
  else if(w.levers.some(([lx,ly],j)=>!s.levers[j]&&Math.abs(p.x-lx)<60&&Math.abs(p.y-ly)<70))view.hint=key?'Press '+key+' to pull the lever':'Tap Drop to pull the lever'
  else if(w.runes.some((g,j)=>s.runes[j].some(v=>v===0)&&by(g.stones[0][0],g.stones[0][1],420,320)&&s.runes[j][0]>=0))view.hint='Hit every stone before its light fades'
  else if(w.cages.some((cg,j)=>s.cages[j]>0&&by(cg.x,cg.y,320)))view.hint='Break the cage to free him'
  else if(w.keys.some(([kx,ky],j)=>!s.keys[j]&&by(kx,ky+320,420,420)))view.hint='The key is at the top. Climb for it'
  else if(w.plates.some(pl=>pl[3]&&!s.gates[pl[2]]&&by(pl[0],pl[1],460,120)))view.hint='The plate wants more weight than you. Bring the stone to it'
  else if(w.plates.some(pl=>!pl[3])&&w.gates.some((g,j)=>g.need===4&&!s.gates[j]&&w.plates.some(pl=>pl[2]===j&&!pl[3])&&Math.abs(p.x-g.x)<280+w.plates.length*320&&p.y>g.y0&&p.y<g.y1+40))view.hint=w.plates.length>1?'Stand on every plate at the same time':'Stand on the plate to open the door'
  else if(w.targets.some((tg,j)=>!s.targets[j]&&by(tg[0],tg[1],420,340)))view.hint='Strike every dart board'
  else if(w.ropes.some(([rx,ry],j)=>!s.ropes[j]&&Math.abs(p.x-rx)<70&&Math.abs(p.y-ry)<70))view.hint=key?'Press '+key+' to throw the rope across':'Tap Drop to throw the rope across'
  else if(w.ropes.some(([rx,ry],j)=>!s.ropes[j]&&by(rx,ry+150,130,60)))view.hint='Too wide to jump. Climb to the post'
  else if(w.chase&&s.tide<w.tideEnd)view.hint='Run. The Tide is behind you'
  else if(w.crates.some(([cx,cy],j)=>s.crates[j]>0&&Math.abs(p.x-cx)<200&&Math.abs(p.y-cy)<90))view.hint='Break the barricade'
  else if(w.wells.some(([wx,wy])=>Math.abs(p.x-wx)<170&&Math.abs(p.y-wy)<20))view.hint='A well. Drop in to see what lies under the road'
  else if(w.pads.some(([px,py,power])=>power>22&&Math.abs(p.x-px)<260&&Math.abs(p.y-py)<20))view.hint='A trampoline. Step on it and steer toward the cliff as you rise'
  else if(w.darks.some(d=>d[1]-d[0]<50000&&Math.abs(p.y-d[3]+40)<30&&p.x>d[0]-320&&p.x<d[0]+160))view.hint=heroWho[p.h][0]?'It is dark in there. '+heroName[p.h]+' lights a candle':'It is dark in there. '+heroName[p.h]+' burns bright enough to see by'
 })
 // Advice about the nearest foe: at once when its guard turned a blow, and for the first few seconds spent near each kind.
 const own=s.p[r.me[0]]
 if(r.nudge.left>0&&r.nudge.k>=0)view.hint=foeTips[r.nudge.k]
 else if(!view.hint&&own&&!own.dead&&!s.stage){
  const near=s.foes.filter(f=>f.hp>0&&Math.abs(f.x-own.x)<460&&(r.tips[f.k]||0)<9000).sort((x,y)=>Math.abs(x.x-own.x)-Math.abs(y.x-own.x))[0]
  const skill=view.keys[0],fight=s.foes.some(f=>f.hp>0&&Math.abs(f.x-own.x)<300&&Math.abs(f.y-own.y)<260)
  // The two things every champion can do and a new player may not find: the ability, the first times a foe is close, and the second jump on the first stage.
  if(!r.skilled&&!own.ab&&fight&&(!near||(r.tips[near.k]||0)>2600))view.hint=(skill?'Press '+skill+' for ':'Tap Ability for ')+skills[own.h].name+': '+skills[own.h].text
  else if(near){view.hint=foeTips[near.k];if(!view.line&&!shell.open())r.tips[near.k]=(r.tips[near.k]||0)+dt}
  else if(!r.hopped&&s.lv===0&&s.t>200)view.hint='Jump again in the air to go higher and further'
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
function camp(s:S){
 const r=run!,next=s.lv+1,host=!r.net||room.you===0,st=stages[s.lv],to=stages[next]
 const fallen=s.p.filter(p=>p.dead).map(p=>heroName[p.h])
 clear(s.lv)
 // What the next stage will be like: the mountain presses harder after an easy stage and eases after a costly one.
 const after=structuredClone(s);advance(after)
 if(!r.net)shell.save('quest'+r.me.length,pack(after))
 shell.modal('qmap','<small>Camp · stage '+(s.lv+1)+' cleared</small><h2>The Road to Hollowhorn</h2>'+atlas(next,next,s.p.map(p=>heroTint[p.h]))+
  '<div class="qsum"><div><small style="color:'+st.rock[1]+'">'+stations[s.lv][0]+' · cleared</small><h3>'+st.name+'</h3><dl><dt>Time</dt><dd>'+Math.floor(s.t/3600)+' min '+Math.floor(s.t/60)%60+' s</dd><dt>Foes beaten</dt><dd>'+s.slain+'</dd><dt>Coins found</dt><dd>'+s.got+'</dd><dt>Height</dt><dd>'+heightOf(s.lv,world(s).exitY).toLocaleString('en')+' m up</dd><dt>Old Tobin</dt><dd>'+(s.saved?'Freed':s.lv<2?'Not met yet':'Still caged')+'</dd><dt>Danger ahead</dt><dd>'+danger(after)+'</dd><dt>Night left</dt><dd>'+(STAGES-1-s.lv)+' of '+STAGES+' hours until sunrise</dd></dl>'+
  '<p>'+(fallen.length?fallen.join(' and ')+' fell here. At camp '+(fallen.length>1?'they stand':'they stand')+' again with three hearts.':'Nobody fell. Everyone rests and gains a heart.')+'</p></div>'+
  '<div><small style="color:'+to.rock[1]+'">Next · '+stations[next][0]+' · '+to.trial+'</small><h3>'+to.name+'</h3><p>'+to.about+'</p><p class="qnote">This camp is your checkpoint. The Rens grow tougher as your weapons grow sharper, and the road eases a little when champions fall.</p></div></div>'+
  (host?shell.btn('qnext','Climb on'):'<p class="qnote">Waiting for the host to climb on.</p>')+shell.btn('qhome',r.net?'Leave party':'Save and leave','local'),'wide')
 if(host)$('qnext').onclick=()=>{if(r.net)send({type:'next'});else{advance(r.s);shell.close()}}
 $('qhome').onclick=()=>leave()
}
function ending(s:S){
 const r=run!
 clear(STAGES-1)
 if(!r.net)shell.save('quest'+r.me.length,'')
 shell.modal('qend','<small>The Crown of Hollowhorn</small><h2>The princess is free</h2>'+atlas(STAGES,STAGES-1,s.p.map(p=>heroTint[p.h]))+
  '<p>The sun came up over Hollowhorn. Where its light touched Morrath and his Rens they burned away, and the mountain is quiet. Glacier walks home with the ones who came for her.</p>'+
  '<div class="qsum"><div><dl><dt>Time on the road</dt><dd>'+Math.floor(s.total/3600)+' min</dd><dt>Old Tobin</dt><dd>'+(s.saved?'Freed, and he rang the bell':'')+'</dd><dt>Times a champion fell</dt><dd>'+s.falls+'</dd></dl></div>'+
  '<div><dl>'+s.p.map((p,i)=>'<dt style="color:'+heroTint[p.h]+'">'+(r.names[i]||heroName[p.h])+'</dt><dd>'+p.kills+' foes</dd>').join('')+'</dl></div></div>'+shell.btn('qhome','Back to the valley'),'wide')
 $('qhome').onclick=()=>leave()
}

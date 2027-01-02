import {portrait,chips,dressed,picked,editor} from './ui/characters.ts'
import './style.css'
import './menu.css'
import './home.css'
import {paintFaces,paintCrowd} from './ui/crowd.ts'
import './i18n/arabic.css'
import './ui/window.css'
import './ui/touch.css'
import {arabic,translate,canonicalName,displayName,graphemes,nameTag} from './i18n/index.ts'
import {initLanguage,languageSetting,wireLanguage,putText} from './i18n/dom.ts'
import {wordmark} from './ui/wordmark.ts'
import {decode,predictCopy} from './wire.ts'
import {scene,groups,modeOf,type Mode,maps,nextMap,tier,tools,zones,profile,heroName,heroNames,clock} from './maps.ts'
import {JUMP,USE,DASH,WARD,DROP,device,colors,seals,names,tick,create,restart,type State} from './sim.ts'
import {draw,type Ping} from './draw.ts'
import {champions,champion,chapters,pages,courts,cheers,type Panel,type Say,type Who} from './lore.ts'
import {loadArt,stage,showcase,type Stage} from './comic.ts'
import {emblem,type Emblem} from './arena/emblems.ts'
import {codeOf} from './cast.ts'
import {look,paintLooks} from './ui/looks.ts'
import {back,frame,joining,notice,section,tile} from './ui/window.ts'
import * as quest from './quest/client.ts'
import {setupArena} from './arena/client.ts'
import {arenaOptions} from './arena/options.ts'
import {load as loadArenaView} from './arena/palette.ts'
import {setMix,song,songNames,playing,sfx,ui,type Sfx} from './audio.ts'
import {glyph,drawn,type Glyph} from './ui/glyphs.ts'
import {showTouch,hideTouch,offer,peek,type Key,type Kit} from './ui/touch.ts'
import {enter,turnIn,pop,burst} from './ui/motion.ts'
const $=(id:string)=>document.getElementById(id)!
const panel=$('panel') as HTMLDialogElement
$('wordmark').innerHTML=wordmark
paintFaces()
initLanguage()
const icons:Record<string,string>={
 swords:'M3 3l5 1 12 15-1 1L4 8ZM21 3l-5 1-3 4m-5 5-5 6 2 2 6-6m5-4 4-4ZM3 15l6 6m6 0 6-6',
 person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2Z',
 settings:'M3 6h4m5 0h9M3 12h11m5 0h2M3 18h5m5 0h8M12 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M19 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M13 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 book:'M3 5Q7 3 12 6Q17 3 21 5V20Q17 18 12 20Q7 18 3 20ZM12 6V20',
 plus:'M12 4v16M4 12h16',
 key:'M15 3a6 6 0 1 1-2 11L6 21H3v-4l7-7a6 6 0 0 1 5-7M16 8h.5',
 pad:'M8 6h8Q20 6 21 12L22 17Q22 22 17 18L15 16H9L7 18Q2 22 2 17L3 12Q4 6 8 6ZM6 11h4M8 9v4M15 12h.1M18 10h.1',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6',
 full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
 shrink:'M3 9h6V3M15 3v6h6M3 15h6v6M15 21v-6h6',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 5 2.3Q12 12 12 14M12 17v.2',
 back:'M20 12H4M11 5l-7 7 7 7',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4',
 restart:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
 menu:'M4 6h16M4 12h16M4 18h16',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2'
}
const icon=(name:string)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
for(const [id,art] of [['coop','adventure'],['race','race'],['story','story'],['arena','arena']] as const)$(id).insertAdjacentHTML('afterbegin',emblem(art))
document.querySelectorAll<HTMLElement>('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon!)))
for(let j=0;j<42;j++){
 const spark=document.createElement('i')
 spark.style.cssText='top:'+Math.random()*100+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*8+'s;animation-duration:'+(4+Math.random()*5)+'s'
 $('stars').append(spark)
}
const read=(key:string)=>{try{return localStorage.getItem('tide-'+key)}catch{return null}}
function save(k:string,v:string){try{localStorage.setItem('tide-'+k,v)}catch{}}
let muted=read('mute')==='true'
function soundUI(){
 $('sound').innerHTML=icon(muted?'mute':'sound')
 $('sound').ariaLabel=muted?'Enable audio':'Mute audio'
}
soundUI()
$('sound').onclick=()=>{muted=!muted;save('mute',String(muted));soundUI();music()}
function screenUI(){
 const full=!!document.fullscreenElement,label=full?'Exit fullscreen':'Fullscreen'
 const button=$('screen')
 button.innerHTML=icon(full?'shrink':'full')+'<span>'+label+'</span>'
 button.title=button.ariaLabel=label
 if($('screenOption'))$('screenOption').textContent=label
}
async function toggleScreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen({navigationUI:'hide'})
 }catch{toast('Fullscreen unavailable in this browser.')}
}
$('screen').onclick=toggleScreen
document.addEventListener('fullscreenchange',screenUI)
window.addEventListener('keydown',e=>{
 if(e.altKey&&e.key==='Enter'&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)void toggleScreen()
 }
},true)
screenUI()
let toastTimer=0
function toast(str:string,ms=2600){
 $('toast').textContent=str;$('toast').hidden=false;clearTimeout(toastTimer)
 toastTimer=window.setTimeout(()=>$('toast').hidden=true,ms)
}
let solo=false,online=false,seat=0,state=create(0),ping:Ping|null=null,phase='home',socket:WebSocket|null=null
let id='',token='',rtt=0,hasCP=false,dialogType='',lastEpoch=0,retries=0
import {held,taps,release,spent,fingers,mask,padBits,presses,using,families,used,watch,share,SKILL,actions,actionNames,bindings,defaults,rebind,resetBindings,restore,stored,owner,bindable,label,keyFor,setLayout,type Action,type Device,type Family,type Press} from './input.ts'
// The player's own keys and mouse buttons, kept on this device.
restore(read('binds'))
const pad=(n:number)=>String(n).padStart(2,'0')
// A dialog may register one painter that the frame loop calls while it is open.
let live:((t:number,dt:number)=>void)|null=null
function modal(type:string,html:string,cls='win small'){
 const fresh=!panel.open||dialogType!==type,body=()=>panel.querySelector<HTMLElement>('.w-body')
 const old=body(),at=old?.scrollTop||0,page=old?.dataset.page
 release();dialogType=type;live=null;panel.className=cls;panel.innerHTML=html
 if(!panel.open)panel.showModal()
 // A question starts on its safe answer, so a button pressed once too often does not leave the game.
 if(fresh)panel.querySelector<HTMLElement>('.w-acts .gold:enabled')?.focus()
 // The same page painted again stays where it was scrolled to.
 const now=body()
 if(now&&!fresh&&now.dataset.page===page)now.scrollTop=at
 paintLooks(panel,performance.now(),prefs.motion)
 if(fresh){opened=performance.now();cue('open');if(prefs.motion&&cls!=='book')enter(now?[...now.children]:[...panel.children])}
}
function close(){panel.close();dialogType='';live=null;release()}
let hush=0,opened=0
function cue(name:Parameters<typeof ui>[0]){hush=performance.now();ui(name)}
document.addEventListener('click',e=>{
 const el=(e.target as Element).closest?.('button,label.hero,label.w-tile,select')
 if(!el||el.closest('#touch')||performance.now()-hush<80)return
 ui(el.matches('#cancel,#quit,#exit,#end,#rclose,#stay,.w-back')?'back':el.matches('.gold,#pick,#go,#host')?'confirm':el.matches('.modes button,#story,label,.rtab,#sound,.face')?'toggle':'press')
})
const btn=(id:string,label:string,cls='action gold')=>'<button class="'+cls+'" id="'+id+'">'+label+'</button>'
function remember(str:string){try{if(str)sessionStorage.setItem('tide-room',str);else sessionStorage.removeItem('tide-room')}catch{}}
function home(message=''){
 solo=false;online=false;phase='home';token=id='';seat=0;remember('')
 socket?.close();socket=null;ping=null;authoritative=null;retries=0
 history.replaceState(null,'',location.pathname)
 document.body.classList.remove('playing','dock');$('home').hidden=false;$('game').hidden=true
 close();music();hideTouch();share(true)
 if(message){toast(message,4700);ui('error')}
}
const hero=(i:number)=>profile(i,{name:read('name'+i)||'',skin:Number(read('skin'+i))})
let heroes=[hero(0),hero(1)],modeName:Mode='coop',inviteOrigin=location.origin,party=false
const fresh=(n:number)=>create(n,1,0,crypto.getRandomValues(new Uint16Array(1))[0])
const numberOf=(n:number)=>pad(groups[modeOf(n)].indexOf(n)+1)
const modeTitles={coop:'Adventure',race:'Race',arena:'Laser arena'}
const objectives={duel:'First to 5 knockouts',rush:'First to 7 shards',crown:'Control the platform alone for 15 seconds'}
const score=(s:State,i:number)=>scene(s).arena==='crown'?(s.flags['score'+i]/60).toFixed(1)+'s':String(s.flags['score'+i])
const option=(k:string,d:number)=>Math.max(0,Math.min(100,Number(read(k)??d)))
const prefs={reduced:read('reduced')==='true',shake:read('shake')?read('shake')==='true':!matchMedia('(prefers-reduced-motion: reduce)').matches,stats:read('stats')==='true',master:option('master',70),music:option('music',35),effects:option('effects',75),labels:read('labels')!=='false',motion:read('motion')?read('motion')==='true':!matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:read('contrast')==='true'}
function volume(){
 setMix({master:prefs.master,music:prefs.music,effects:prefs.effects,muted})
 document.body.classList.toggle('still',!prefs.motion)
 document.body.classList.toggle('clear',prefs.contrast)
}
// Tracks cross-fade when the zone or mode changes. The Arena names its own: each new stage has a piece.
let arena:ReturnType<typeof setupArena>
function music(){
 const level=maps[state.level]
 volume()
 song(phase==='play'||phase==='won'?level.race||level.arena?'race':level.zone%2?'forge':'cistern':modeName==='race'?'sprint':modeName==='arena'?arena?.tune()??'race':'cistern')
}
function options(){
 const slider=(key:'master'|'music'|'effects',title:string)=>'<label class="slider"><b>'+title+'</b><input id="'+key+'" type="range" min="0" max="100" value="'+prefs[key]+'"><output id="'+key+'V">'+prefs[key]+'%</output></label>'
 const check=(key:'labels'|'motion'|'contrast'|'stats'|'shake'|'reduced',title:string,tip:string,art:Emblem)=>tile(key,title,tip,art,prefs[key])
 modal('settings',frame({title:'Settings',art:'gear',sub:'Saved on this device',back:back('ok'),tabs:settingsTabs(0),
  body:'<div class="s-page">'+
   section('Sound',slider('master','Master')+slider('music','Music')+slider('effects','Effects')+'<p class="s-song">Now playing · '+songNames[playing()||'cistern']+'</p>')+
   section('Language and screen','<div class="s-screen">'+languageSetting+'<button id="screenOption" class="action">'+(document.fullscreenElement?'Exit fullscreen':'Fullscreen')+'</button></div>')+
   section('Picture','<div class="r-tiles">'+check('labels','Show codenames','Names above the couriers','solo')+check('contrast','High contrast','Brighter edges and text','view')+check('motion','Ambient motion','Moving pictures in the menus','moments')+check('stats','Show FPS counter','Frames drawn each second','time')+'</div>')+
   section('Arena','<div class="r-tiles">'+check('shake','Arena hit shake','The picture jolts on a hard blow','slam')+check('reduced','Reduced Arena effects','Fewer sparks and flashes','healing')+'</div>')+'</div>'}),'win')
 $('screenOption').onclick=toggleScreen
 settingsLinks()
 wireLanguage()
 for(const key of ['master','music','effects'] as const){
  $(key).oninput=()=>{prefs[key]=Number(($(key) as HTMLInputElement).value);$(key+'V').textContent=prefs[key]+'%';save(key,String(prefs[key]));muted=false;save('mute','false');soundUI();music()}
 }
 for(const key of ['labels','contrast','motion','stats','shake','reduced'] as const){
  $(key).onchange=()=>{prefs[key]=($(key) as HTMLInputElement).checked;save(key,String(prefs[key]));volume()}
 }
 $('ok').onclick=close
}
// The three pages of the settings share one row of tabs.
const settingsTabs=(at:number)=>'<nav class="w-tabs">'+([['general','General','sound'],['arenaview','Arena view','view'],['binds','Controls','controls']] as const).map(([id,label,art],i)=>'<button id="'+id+'" aria-pressed="'+(i===at)+'">'+emblem(art)+'<span>'+label+'</span></button>').join('')+'</nav>'
function settingsLinks(){
 $('general').onclick=options
 $('binds').onclick=()=>rebinds(options)
 $('arenaview').onclick=()=>{arenaOptions(modal,options,settingsTabs(1),settingsLinks)}
}
$('settings').onclick=options
loadArenaView()
// Controls: every action's keys and mouse buttons, for both players. A cell holds two slots. Choosing a slot listens
// for the next key or mouse button. A code that is already in use trades places with the one it replaces.
const also:Partial<Record<Action,string>>={attack:'Use or shoot',roll:'Dash',spell:'Ward',act:'Drop through ledges',ability:'Story mode'}
let listening:{p:number,a:Action,s:number}|null=null,bindsBack=()=>{},eat=-1,eatUntil=0,pointerKind='mouse'
const slotName=(p:number,a:Action)=>actionNames[a]+' (Player '+(p+1)+')'
const say=(text:string)=>{$('bsay').textContent=text}
function rebinds(back_:()=>void){
 const row=(a:Action)=>'<tr><th scope="row">'+actionNames[a]+(also[a]?'<i>'+also[a]+'</i>':'')+'</th>'+[0,1].map(p=>'<td><div class="bcell">'+[0,1].map(n=>'<button class="bkey" data-p="'+p+'" data-a="'+a+'" data-s="'+n+'"></button>').join('')+'</div></td>').join('')+'</tr>'
 bindsBack=back_;listening=null
 modal('controls',frame({title:'Controls',art:'controls',sub:'Settings',back:back('bback'),tabs:back_===options?settingsTabs(2):'',
  body:'<p class="bnote">Choose a key below, then press the key or mouse button you want in its place. Alone or online, both sets work for the one player. Mouse buttons work while the pointer is on the game. Controllers and touch keep their own layout.</p><table class="btable"><thead><tr><th scope="col">Action</th><th scope="col">Player 1</th><th scope="col">Player 2 <i>(same keyboard)</i></th></tr></thead><tbody>'+actions.map(row).join('')+'</tbody></table>',
  foot:'<p class="bsay" id="bsay" role="status" aria-live="polite"></p><div class="bfoot" id="bfoot"></div>'}),'win keys')
 if(back_===options)settingsLinks()
 $('bback').onclick=()=>bindsBack()
 panel.querySelectorAll<HTMLButtonElement>('.bkey').forEach(b=>b.onclick=()=>{
  const p=Number(b.dataset.p),a=b.dataset.a as Action
  listening={p,a,s:Math.min(Number(b.dataset.s),bindings[p][a].length)};bindsFoot(false)
  say('Press a key or mouse button for '+slotName(p,a)+'. Esc cancels'+(bindings[p][a].length>1?', Backspace removes this key.':'.'))
 })
 bindsFoot(false);say('Esc, H, Tab and the F keys stay with the game.')
 panel.querySelector<HTMLElement>('.bkey')!.focus()
}
// The two buttons under the table. Reset asks once more before it changes anything.
function bindsFoot(asking:boolean){
 $('bfoot').innerHTML=asking?btn('byes','Yes, reset','action')+btn('bno','Keep my keys'):btn('breset','Reset to defaults','action')+btn('bdone','Done')
 if(asking){
  say('Put every key and mouse button back to its default?')
  $('byes').onclick=()=>{resetBindings();bindsSaved();bindsFoot(false);say('Every key is back to its default.');$('bdone').focus()}
  $('bno').onclick=()=>{bindsFoot(false);say('Nothing changed.');$('breset').focus()}
  $('bno').focus()
 }else{
  $('breset').onclick=()=>{listening=null;bindsFoot(true)}
  $('bdone').onclick=()=>bindsBack()
 }
 paintBinds()
}
function paintBinds(){
 panel.querySelectorAll<HTMLButtonElement>('.bkey').forEach(b=>{
  const p=Number(b.dataset.p),a=b.dataset.a as Action,n=Number(b.dataset.s),code=bindings[p][a][n],on=!!listening&&listening.p===p&&listening.a===a&&listening.s===n
  b.classList.toggle('listening',on);b.classList.toggle('empty',!code&&!on)
  b.innerHTML=on?'Press a key or mouse button…':!code?'<span aria-hidden="true">+</span>':code.startsWith('Mouse')?cap(code)+esc(label(code)):keycap(code)
  b.ariaLabel=slotName(p,a)+(on?': press a key or mouse button':code?(n?', second key: ':': ')+(said[code]||label(code))+'. Change':': add a second key')
 })
 panel.querySelectorAll('.bcell').forEach(c=>c.classList.toggle('listening',!!c.querySelector('.listening')))
 const reset=document.getElementById('breset') as HTMLButtonElement|null
 if(reset)reset.disabled=JSON.stringify(bindings)===JSON.stringify(defaults)
}
function bindsSaved(){
 save('binds',stored())
 if(phase==='play'||phase==='quest')controls()
}
function heard(text:string){listening=null;paintBinds();say(text)}
// Binds what was pressed to the slot that is listening and says what moved.
function take(code:string){
 const {p,a,s:n}=listening!,name=label(code),r=rebind(p,a,n,code),m=r.moved
 if(!r.ok)return heard(m?name+' is the only key for '+slotName(m.player,m.action)+'. Give that action another key first.':'Nothing changed.')
 bindsSaved()
 heard(slotName(p,a)+' is now '+name+'.'+(m?' '+(m.player===p?actionNames[m.action]:slotName(m.player,m.action))+', which used '+name+', '+(m.code?'is now '+label(m.code):'keeps '+label(bindings[m.player][m.action][0]))+'.':''))
}
// While a slot listens, the next key or mouse button belongs to it alone: nothing else on the page may act on it.
const hearing=()=>{
 if(listening&&(dialogType!=='controls'||!panel.open))listening=null
 return !!listening
}
window.addEventListener('keydown',e=>{
 if(!hearing())return
 e.preventDefault();e.stopImmediatePropagation()
 if(e.repeat)return
 const {p,a,s:n}=listening!
 if(e.code==='Escape')heard('Nothing changed.')
 else if(e.code==='Backspace'||e.code==='Delete'){
  const r=rebind(p,a,n,'')
  if(r.ok)bindsSaved()
  heard(r.ok?slotName(p,a)+' no longer uses '+label(r.from)+'.':r.from?actionNames[a]+' needs at least one key.':'Nothing changed.')
 }
 else if(e.ctrlKey||e.altKey||e.metaKey)say('Keys held with Ctrl, Alt or the system key cannot be used. Press another key, or Esc to cancel.')
 else if(!bindable(e.code))say((label(e.code)||'That key')+' is kept by the game. Press another key, or Esc to cancel.')
 else take(e.code)
},true)
window.addEventListener('pointerdown',e=>{pointerKind=e.pointerType},true)
window.addEventListener('mousedown',e=>{
 eat=-1;eatUntil=0
 if(!hearing())return
 e.preventDefault();e.stopImmediatePropagation();eat=e.button
 // A finger is not a mouse button: a tap only stops the listening.
 if(pointerKind!=='mouse')heard('Nothing changed.')
 else if(e.button>4)say('That mouse button cannot be used. Press another, or Esc to cancel.')
 else take('Mouse'+e.button)
},true)
// The rest of a captured press (its release, then its click or menu) is swallowed, so it cannot press a button under
// the pointer. Only that mouse button, and only for a moment after its release: a click made with a key passes.
for(const type of ['mouseup','click','auxclick','dblclick','contextmenu'] as const)window.addEventListener(type,e=>{
 if(e.button!==eat||(eatUntil&&performance.now()>eatUntil)||(type!=='mouseup'&&!e.detail&&type!=='contextmenu'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(type==='mouseup')eatUntil=performance.now()+150
},true)
window.addEventListener('blur',()=>{if(hearing())heard('Nothing changed.')})
volume()
document.addEventListener('pointerdown',music)
document.addEventListener('keydown',music,{once:true})
const gameModes={
 coop:{description:'Solve puzzles together or play both heroes solo.',host:'Create room'},
 race:{description:'Dodge traps and beat a friend to the finish.',host:'Create race'},
 story:{description:'Climb Mount Hollowhorn and rescue Princess Glacier.',host:'Create party'},
 arena:{description:'Last player standing for 2–5 friends, or a classic duel.',host:'Create arena'}
}
let storyTab=false
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function mode(value:keyof typeof gameModes){
 const selected=gameModes[value]
 storyTab=value==='story'
 modeName=value==='story'?'coop':value
 document.body.dataset.mode=value
 const info=$('modeInfo')
 info.textContent=selected.description
 if(prefs.motion&&!reducedMotion.matches){
  info.getAnimations().forEach(animation=>animation.cancel())
  info.animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'})
 }
 $('solo').hidden=modeName!=='coop'
 $('join').innerHTML=icon('key')+(storyTab?'Join party':'Join room')
 for(const id of Object.keys(gameModes))$(id).setAttribute('aria-pressed',String(id===value))
 document.body.classList.toggle('versus',value==='arena')
 $('host').innerHTML=icon('plus')+selected.host
 music()
}
for(const key of ['coop','race','story','arena'] as const)$(key).onclick=()=>mode(key)
function unlocked(){
 let n=0
 while(n<3&&read('earned'+(n+1)))n++
 return n
}
function best(n:number){return Number(read('best2-'+n))||0}
function choose(level:number){
 return '<select id="level" aria-label="Choose map">'+maps.map((m,i)=>{
  if(modeOf(i)!==modeOf(level))return ''
  const done=best(i)
  return '<option value="'+i+'" '+(i===level?'selected':'')+'>'+numberOf(i)+' · '+m.name+(done?' · '+tier(i,done):'')+'</option>'
 }).join('')+'</select>'
}
// Every map of the mode as a numbered button, next to the list, with the medal it has earned.
const strip=(at:number)=>'<div class="lv-strip" role="group" aria-label="Choose map">'+groups[modeOf(at)].map(n=>{
 const done=best(n)
 return '<button data-level="'+n+'" title="'+maps[n].name+'" aria-label="'+numberOf(n)+' · '+maps[n].name+'" aria-pressed="'+(n===at)+'" class="'+(done?tier(n,done).toLowerCase():'')+'">'+numberOf(n)+'</button>'
}).join('')+'</div>'
function mapDetails(n:number){
 const m=maps[n],time=best(n)
 if(m.arena)return meta(n)
 const gear=m.gear?tools[m.gear]:'Base kit'
 const note=m.race?'':m.gear>unlocked()?'Practice kit · Clear map '+pad((unlocked()+1)*3)+' to earn '+tools[unlocked()+1]:'Gear earned  '+unlocked()+' / 3'
 const place=zones[m.zone]+(m.legs?' · '+m.legs.length+' rooms':m.laps?' · '+m.laps+' laps':'')
 return '<div class="place"><strong>'+place+'</strong><span>'+gear+(note?' · '+note:'')+'</span></div>'+
  '<div class="medals"><span>Diamond<b>'+clock(m.par*60)+'</b></span><span>Gold<b>'+clock(m.par*96)+'</b></span>'+
  (time?'<span>Best<b>'+clock(time)+'</b></span>':'')+'</div>'
}
function meta(n:number){
 const m=maps[n],time=best(n)
 if(m.arena)return '<div class="mapinfo"><b>'+objectives[m.arena]+'</b><br>2 min limit · 3 hits per knockout · Hold Use to fire<br>'+both('act')+' drops through ledges · '+both('roll')+' dashes</div>'
 return '<div class="mapinfo"><b>'+zones[m.zone]+(m.legs?' · '+m.legs.length+' rooms':m.laps?' · '+m.laps+' laps':'')+'</b> &nbsp; · &nbsp; '+(m.gear?tools[m.gear]+(m.gear>unlocked()&&!m.race?' · Practice kit':''):'Base kit')+
 '<br>Diamond '+clock(m.par*60)+' &nbsp; · &nbsp; Gold '+clock(m.par*96)+(time?'<br>Best '+clock(time)+' · '+tier(n,time):'')+(m.race?'':(m.gear>unlocked()?'<br>Clear map '+pad((unlocked()+1)*3)+' to earn '+tools[unlocked()+1]:'<br>Gear earned · '+unlocked()+' / 3'))+'</div>'
}
function editEvents(i:number,reopen:()=>void){
 $('stage'+i).closest('fieldset')!.onchange=e=>{
  const input=e.target as HTMLInputElement,name=$('nickname'+i) as HTMLInputElement
  if(input.type!=='radio')return
  const other=input.name==='skin'+i
  dressed(i,other)
  // Somebody who never chose a codename carries the champion's.
  if(other&&(heroNames[i].includes(canonicalName(name.value))||!name.value))name.value=displayName(heroName(i,picked(i)))
 }
 $('story'+i).onclick=()=>{
  const j=picked(i)
  document.querySelectorAll<HTMLInputElement>('.name').forEach(n=>saveHero(Number(n.id.slice(-1))))
  book('tale',champion(i,j).id,reopen)
 }
}
function saveHero(i:number){
 const a=profile(i,{name:canonicalName(($('nickname'+i) as HTMLInputElement).value),skin:picked(i)})
 save('name'+i,a.name);save('skin'+i,String(a.skin))
 heroes[i]=a
}
// Chronicle: the in-game character bible, read as a comic. Pages come from lore.ts.
let artReady=''
const esc=(v:string)=>v.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]!))
const everyone=champions.flat(),inks=['#a83a0c','#0a6480']
const plain=(value:string)=>arabic?translate(value):value.replace(/foundling/g,'child who was left behind').replace(/astronomer/g,'star scientist').replace(/oracle/g,'seer').replace(/courier/g,'messenger').replace(/warden/g,'guardian').replace(/tended/g,'looked after').replace(/thickened/g,'grew thicker').replace(/swore/g,'promised').replace(/unarmed/g,'without a weapon').replace(/reluctant/g,'unwilling at first').replace(/smuggler/g,'secret trader').replace(/scarce/g,'hard to find').replace(/treason/g,'betrayal').replace(/foresee/g,'see in advance').replace(/mid-charge/g,'while they were charging').replace(/haggles/g,'argues over prices').replace(/serene/g,'calm').replace(/far-sighted/g,'able to see far ahead').replace(/keepsake/g,'special item').replace(/…/g,'...').replace(/’/g,"'").replace(/“|”/g,'"').replace(/—/g,' - ').trim()
// Panels and cards already read, shared by every visit on this browser.
const seen=new Set<string>()
try{for(const v of JSON.parse(read('seen')||'[]'))seen.add(String(v))}catch{}
function mark(id:string){if(!seen.has(id)){seen.add(id);save('seen',JSON.stringify([...seen]))}}
let leaf=0,shown=0,typing=-1,typed=0,stages:(Stage&{still?:boolean})[]=[],after:(()=>void)|null=null,cardWho:Who|null=null
// The reader holds one shelf at a time: the valley's story, the six champion cards, or one champion's back story.
type Shelf='story'|'cast'|'tale'
let shelf=pages,shelfKind:Shelf='story'
const sayHTML=(v:Say)=>{
 const ch=everyone.find(c=>c.id===v.who)!
 return '<p class="say '+(v.tail===1?'tr':v.tail===-1?'tl':'quote')+'" style="'+(v.tail===1?'right:'+(100-v.x):'left:'+v.x)+'%;top:'+v.y+'%;--who:'+inks[ch.who[0]]+'"><b>'+ch.name+'</b>'+esc(plain(v.text))+'</p>'
}
const capHTML=(low='')=>'<figcaption class="cap'+low+'"><span></span><span class="ghost"></span></figcaption>'
const panelHTML=(p:Panel)=>'<figure class="panel s'+p.span+'">'+capHTML()+'<div class="art"><canvas aria-hidden="true"></canvas>'+(p.say||[]).map(sayHTML).join('')+'</div>'+(p.text2?capHTML(' low'):'')+'</figure>'
function cardHTML([i,j]:Who){
 const ch=champion(i,j),fact=(k:string,v:string)=>'<div><dt>'+k+'</dt><dd>'+esc(plain(v))+'</dd></div>'
 const bonds=ch.bonds.map(([name,text])=>{
  const o=everyone.find(c=>c.name===name)!
  return '<dd class="bond">'+portrait(o.who[0],o.who[1])+'<span><b>'+name+'</b> '+esc(text)+'</span></dd>'
 }).join('')
 return '<article class="card" style="--element:'+colors[i]+'"><div class="cardart"><canvas id="show" width="600" height="760" aria-hidden="true"></canvas>'+portrait(i,j)+'</div><div class="cardtext"><small>'+courts[i]+' · '+ch.role+'</small><h3>'+ch.name+' <em>'+ch.title+'</em></h3><blockquote>“'+esc(ch.motto)+'”</blockquote>'+chips(ch.traits)+'<dl class="facts">'+fact('Nature',ch.nature)+fact('Attire',ch.attire)+fact('Aura',ch.aura)+fact('Keepsake',ch.keepsake)+fact('Home',ch.home)+'<div><dt>Bonds</dt>'+bonds+'</div></dl>'+'<div class="cardacts">'+btn('tale','Back story')+btn('pick','Play as '+ch.name,'action')+'</div></div></article>'
}
// Shows the first n characters of a panel's captions. The unseen rest still takes up its space,
// so lines never jump while the text types out. Returns true once everything is visible.
const captionParts=new Map<string,string[]>()
function captionChars(s:string){
 let parts=captionParts.get(s)
 if(!parts){parts=graphemes(s);captionParts.set(s,parts)}
 return parts
}
function captions(k:number,n:number){
 const p=shelf[leaf].panels[k]
 let left=n
 $('page').children[k].querySelectorAll('.cap').forEach((el,q)=>{
  const full=captionChars(plain(q?p.text2!:p.text)),m=Math.max(0,Math.min(full.length,left))
  el.children[0].textContent=full.slice(0,m).join('');el.children[1].textContent=full.slice(m).join('');left-=full.length
 })
 return left>=0
}
function settle(k:number){
 captions(k,1e9);$('page').children[k].classList.add('in','done');mark(shelf[leaf].panels[k].id)
 if(typing===k)typing=-1
}
function reveal(k:number,instant:boolean){
 shown=k+1
 const fig=$('page').children[k]
 fig.classList.add('in')
 if(instant||!prefs.motion)settle(k)
 else{typing=k;typed=0;captions(k,0)}
 if(matchMedia('(max-width:820px),(max-aspect-ratio:1/1)').matches)fig.scrollIntoView({behavior:prefs.motion?'smooth':'auto',block:'nearest'})
}
function marks(){
 const pg=shelf[leaf]
 document.querySelectorAll<HTMLElement>('.rtab').forEach(b=>{
  const n=Number(b.dataset.n)
  b.setAttribute('aria-current',String(n===pg.chapter))
  b.classList.toggle('done',shelf.filter(q=>q.chapter===n).every(q=>q.card?seen.has(q.id):q.panels.every(v=>seen.has(v.id))))
 })
 $('rcount').textContent=shelfKind==='tale'?'Back story':(shelfKind==='cast'?'Champion ':'Page ')+(leaf+1)+' of '+shelf.length
 ;($('rprev') as HTMLButtonElement).disabled=!leaf
 $('rnext').textContent=leaf===shelf.length-1&&typing<0&&shown>=pg.panels.length?(shelfKind==='tale'?'Back to the card':shelfKind==='cast'?'Close':'Close book'):'Next  ▸'
}
function turn(n:number,whole=false){
 const from=leaf
 leaf=Math.max(0,Math.min(shelf.length-1,n))
 const pg=shelf[leaf],ch=chapters[pg.chapter],el=$('page')
 if(leaf!==from){cue('page');if(prefs.motion)turnIn(el,leaf>from?1:-1)}
 if(shelfKind==='story')save('page',pg.id)
 el.parentElement!.style.setProperty('--accent',ch.who?colors[ch.who[0]]:'#ffe298')
 $('rkicker').textContent=shelfKind==='cast'?'Champions · '+courts[pg.card![0]]:shelfKind==='tale'?'Back story · '+ch.kicker:'Chronicle · '+ch.kicker
 $('rname').textContent=pg.card?champion(pg.card[0],pg.card[1]).name+', '+champion(pg.card[0],pg.card[1]).title:ch.title
 typing=-1;shown=0;stages=[];cardWho=pg.card||null
 if(pg.card){
  el.className='page profile';el.innerHTML=cardHTML(pg.card);mark(pg.id)
  $('pick').onclick=()=>adopt(pg.card!)
  // The back story opens on its own shelf and closing it comes back to this card.
  $('tale').onclick=()=>{const back=after;book('tale',ch.id,()=>book('cast',ch.id+'-card',back))}
 }else{
  el.className='page story n'+pg.panels.length
  el.innerHTML=pg.panels.map(panelHTML).join('')
  pg.panels.forEach((p,k)=>el.children[k].setAttribute('aria-label',[p.text,p.text2,...(p.say||[]).map(v=>everyone.find(c=>c.id===v.who)!.name+' says: '+v.text)].filter(Boolean).join(' ')))
  stages=pg.panels.map((p,k)=>stage(el.children[k].querySelector('canvas')!,p))
  if(whole||pg.panels.every(p=>seen.has(p.id)))pg.panels.forEach((_,k)=>reveal(k,true))
  else reveal(0,false)
 }
 el.scrollTop=0
 marks()
}
function advance(){
 const pg=shelf[leaf]
 if(typing>=0)settle(typing)
 else if(shown<pg.panels.length){reveal(shown,false);cue('move')}
 else if(leaf===shelf.length-1)return shut()
 else turn(leaf+1)
 marks()
}
const retreat=()=>{if(leaf)turn(leaf-1,true)}
function shut(){
 const back=after
 after=null;close();back?.()
}
function adopt([i,j]:Who){
 if(heroNames[i].includes(hero(i).name))save('name'+i,'')
 save('skin'+i,String(j))
 if(!online)heroes[i]=hero(i)
 toast(champion(i,j).name+' is now your '+names[i]+' courier.')
}
function book(kind:Shelf='story',id='',back:(()=>void)|null=null){
 void loadArt().then(()=>artReady='+')
 shelfKind=kind
 shelf=kind==='cast'?pages.filter(q=>q.card):kind==='tale'?pages.filter(q=>q.id===id):pages.filter(q=>!chapters[q.chapter].who)
 const start=kind==='tale'?0:shelf.findIndex(q=>q.id===(id||read('page')))
 const tabs=kind==='tale'?'':chapters.map((ch,n)=>!ch.who===(kind==='cast')?'':'<button class="rtab" data-n="'+n+'" title="'+ch.kicker+' · '+ch.title+'" aria-label="'+ch.kicker+': '+ch.title+'">'+(ch.who?portrait(ch.who[0],ch.who[1]):'<span aria-hidden="true">'+(ch.id==='rens'?'☠':n?'✦':'☾')+'</span>')+'</button>').join('')
 modal('book','<div class="reader"><div class="rhead"><button class="tool" id="rclose" aria-label="Close the Chronicle" title="Close (Esc)">'+icon('back')+'</button><div class="rtitle"><small id="rkicker"></small><strong id="rname"></strong></div><nav class="rtabs" aria-label="Chapters">'+tabs+'</nav></div><div class="page" id="page"></div><div class="rfoot">'+btn('rprev','◂  Back','action')+'<span id="rcount"></span>'+btn('rnext','Next')+'<small class="rhint">→ or Space to continue · Esc to close</small></div></div>','book')
 after=back
 $('rclose').onclick=shut;$('rnext').onclick=advance;$('rprev').onclick=retreat
 document.querySelectorAll<HTMLElement>('.rtab').forEach(b=>b.onclick=()=>turn(shelf.findIndex(q=>q.chapter===Number(b.dataset.n))))
 const page=$('page')
 let from=0
 page.onclick=e=>{if(!(e.target as HTMLElement).closest('button,.cardtext'))advance()}
 page.ontouchstart=e=>{from=e.touches[0].clientX}
 page.ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-from
  if(Math.abs(dx)>60){e.preventDefault();if(arabic?dx>0:dx<0)advance();else retreat()}
 }
 leaf=Math.max(0,start);turn(leaf,kind==='cast')
 live=(t,dt)=>{
  if(typing>=0){
   typed+=dt*.075
   if(captions(typing,Math.floor(typed))){settle(typing);marks()}
  }
  stages.forEach((s,k)=>{if(k<shown&&(prefs.motion||!s.still)){s.paint(t);s.still=s.ready}})
  const cv=document.getElementById('show') as HTMLCanvasElement|null
  if(cv&&cardWho&&(prefs.motion||cv.dataset.done!==artReady+leaf)){
   showcase(cv,champion(cardWho[0],cardWho[1]).id,cardWho,t,4.7);cv.dataset.done=artReady+leaf
  }
 }
 $('rnext').focus()
}
// One press turns one step, even when the key is held down.
panel.addEventListener('keydown',e=>{
 if(dialogType!=='book')return
 if(e.repeat){if(/^(Enter|Space|Arrow|Page)/.test(e.code))e.preventDefault();return}
 const onButton=(e.target as HTMLElement).tagName==='BUTTON'
 if(e.code===(arabic?'ArrowLeft':'ArrowRight')||e.code==='PageDown'||(e.code==='Space'&&!onButton)){e.preventDefault();advance()}
 else if(e.code===(arabic?'ArrowRight':'ArrowLeft')||e.code==='PageUp'){e.preventDefault();retreat()}
})
window.addEventListener('resize',()=>{for(const v of stages)v.still=false})
$('chronicle').onclick=()=>book()
$('cast').innerHTML='<small>Meet the couriers</small><div>'+everyone.map(ch=>'<button class="face" title="'+ch.name+'" aria-label="'+ch.name+'">'+portrait(...ch.who)+'</button>').join('')+'</div>'
document.querySelectorAll<HTMLButtonElement>('#cast .face').forEach((button,i)=>{
 button.onclick=()=>book('cast',everyone[i].id+'-card')
})
if(prefs.motion)enter([...document.querySelectorAll('#chronicle,.modes,.network>*')],.05)
function help(){
 if(phase==='battle')return arena.help()
 const card=(title:string,text:string,wide=false)=>section(title,'<div class="rules-tip">'+text+'</div>','',wide?'':'g-half')
 const page=(body:string,foot='')=>modal('help',frame({title:'Field guide',art:'guide',body:'<div class="g-page">'+body+'</div>',foot:foot+btn('ok','Got it')}),'win')
 if(using[0]==='touch')page(
  card('Move and jump','<p>Put your left thumb anywhere on the left side and slide. Hold Jump for height.</p>')+
  card('Adventure','<p>Use pulls levers and turns shrines. Alone, Switch changes courier: park one, then move the other. Hold Use at both shrines to swap powers.</p>')+
  card('Same screen','<p>Each player has the arrows and buttons of one side.</p>')+
  card('Story','<p>Attack, Roll through danger, and press Ability when it is full. Use and Spell appear when you need them.</p>')+
  card('Arena','<p>Slide the right thumb to aim and fire, or tap to fire at the nearest opponent.</p>')+
  card('Menu','<p>The button in the corner opens the menu. Turn the phone sideways for the largest picture.</p>'))
 else{
  const keys=(list:[string,string][])=>'<div class="g-keys">'+list.map(([k,v])=>'<div class="g-key"><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'
  const f=families[0],pads=([['move','Move'],['a','Jump'],['x','Use or shoot'],['b','Dash'],['y','Ward'],['lb','Drop through a ledge, or d-pad down'],['rb','Switch courier, or the ability in Story mode'],['back','Restart'],['start','Leave or resume']] as const).map(([k,v])=>[glyph((f+'_'+k) as Glyph,spoken((f+'_'+k) as Glyph)),v] as [string,string])
  page(
   [0,1].map(i=>card(i?'Local Water':'Online or Fire',keys([[kbd(i,'left')+' '+kbd(i,'right'),'Move'],[kbd(i,'jump'),'Jump'],[kbd(i,'attack'),'Use'],[kbd(i,'roll'),'Dash'],[kbd(i,'spell'),'Ward'],[kbd(i,'ability'),'Ability']]))).join('')+
   card('Alone','<p>Tab switches couriers. Park one at a shrine or drum, move the other into position and hold '+kbd(0,'attack')+' to activate both.</p><p>Alone or online both sets are yours. Change any key or mouse button in Settings, under Controls.</p>')+
   card('Puzzles','<p>Use the arch matching your current power. In a race, reach your own finish first. Purple spikes hurt everyone.</p><p>Hold jump for height. Hold use at both shrines to swap powers. Push carts by walking into them. Stand still on a powered lift.</p><p>Light every crystal on the shared panel. The inlaid diamonds on each mirror show which lights it flips.</p>')+
   card('Gear',keys([[both('roll'),'Gale sash · Dash'],[kbd(0,'jump')+' '+kbd(0,'jump'),'Sky greaves · Jump again in midair'],[both('spell'),'Prism ward · Repel red hazards']]))+
   card('Archives','<p>Tap Use to cycle a dial. Stand at both dials to charge them. Mix additive light. Hold Use together at drums. Flashing floor slots signal a blade.</p>')+
   card('Story mode','<p>Climb Mount Hollowhorn through eight stages to free Princess Glacier, alone or with up to five players online. Each stage has its own trial: a key to climb for, plates to stand on together, dart boards, ropes to throw, a cave, a chase.</p><p>Every champion has an ability of their own that takes time to come back. Five hearts each. Coins are shared. Each camp is a checkpoint.</p>'+keys([[both('attack'),'Attack'],[both('roll'),'Roll through danger'],[both('spell'),'Cast the spell you bought'],[both('act'),'Trade with Pim and pull levers'],[both('ability'),'Ability']]))+
   card('Classic arena','<p>Face your rival and hold Use to shoot. Purple barriers stop lasers. Shooting cancels your ward. Drop through a ledge with '+both('act',' or ')+'.</p><p>'+(owner('Mouse0')?'':'Click to ping · ')+'<kbd>R</kbd> restart · <kbd>Esc</kbd> leave</p><p>Online matches continue during menus.</p>')+
   card('Controller','<p>On one keyboard the first controller is Fire and the second is Water. Alone or online, any controller is yours.</p>'+keys(pads)+'<p>In menus the stick or d-pad moves, '+glyph(`${f}_a`,spoken(`${f}_a`))+' confirms and '+glyph(`${f}_b`,spoken(`${f}_b`))+' goes back.</p>',true)+
   card('Touch','<p>On a phone or tablet, drag anywhere on the left half to move and use the buttons on the right.</p>')+
   card('Chronicle','<p>Read how the Turning began and how the Rens came, from the main screen. Select a courier there to open their card and back story.</p>'),
   btn('binds','Change controls…','action'))
 }
 if($('binds'))$('binds').onclick=()=>rebinds(help)
 $('ok').onclick=close
}
$('help').onclick=help
$('guide').onclick=help
$('local').onclick=()=>storyTab?quest.openLocal(2):modeName==='arena'?arena.open('local'):localSetup(false)
$('solo').onclick=()=>storyTab?quest.openLocal(1):localSetup(true)
function localSetup(single:boolean,level=-1){
 const last=Number(read('last2')),n=groups[modeName].includes(level)?level:groups[modeName].includes(last)?last:groups[modeName][0]
 const start=modeName==='arena'?'Start match':modeName==='race'?'Start race':'Start chamber'
 modal('local',frame({title:'Choose your couriers',art:modeName==='race'?'race':modeName==='arena'?'classic':'adventure',sub:single?'Single player':using[0]==='touch'?'Same screen':'Same keyboard',back:back('cancel'),
  body:'<div class="l-page"><section class="lv"><div class="map-select"><button id="prevMap" aria-label="Previous map">'+icon('back')+'</button><label><small>'+modeTitles[modeName]+'</small>'+choose(n)+'</label><button id="nextMap" aria-label="Next map">'+icon('back')+'</button></div><div id="meta" aria-live="polite">'+mapDetails(n)+'</div>'+strip(n)+'</section>'+
   '<div class="duo">'+editor(0,hero(0))+editor(1,hero(1))+'</div></div>',
  foot:'<div class="w-sum"><span>'+(single?'<kbd>Tab</kbd> Switch couriers during play':using[0]==='touch'?'':[0,1].map(i=>kbd(i,'left')+' '+kbd(i,'right')+' '+names[i]).join(' &nbsp; '))+'</span></div><button id="go" class="action gold">'+start+'</button>'}),'win setup')
 const sel=$('level') as HTMLSelectElement
 for(const i of [0,1])editEvents(i,()=>localSetup(single,Number(sel.value)))
 sel.onchange=()=>{
  $('meta').innerHTML=mapDetails(Number(sel.value))
  for(const b of panel.querySelectorAll<HTMLElement>('.lv-strip button'))b.setAttribute('aria-pressed',String(b.dataset.level===sel.value))
 }
 for(const b of panel.querySelectorAll<HTMLElement>('.lv-strip button'))b.onclick=()=>{sel.value=b.dataset.level!;sel.dispatchEvent(new Event('change'))}
 for(const [id,step] of [['prevMap',-1],['nextMap',1]] as const){
  $(id).onclick=()=>{
   sel.selectedIndex=(sel.selectedIndex+step+sel.length)%sel.length
   sel.dispatchEvent(new Event('change'))
  }
 }
 $('cancel').onclick=close
 $('go').onclick=()=>{saveHero(0);saveHero(1);solo=single;online=false;seat=0;state=fresh(Number(sel.value));begin()}
}
function begin(){
 if(solo)seat=0
 close();phase='play';ping=null;lastEpoch=state.epoch;hasCP=false;lastTime=performance.now();acc=0
 const m=maps[state.level]
 document.body.classList.add('playing');$('home').hidden=true;$('game').hidden=false
 $('chapter').textContent=zones[m.zone]+'  /  '+numberOf(state.level)+' of '+groups[modeOf(state.level)].length
 $('title').textContent=m.name
 share(solo||online)
 if(!solo&&!online&&using[1]==='touch')using[1]='keys'
 immerse()
 const instructions=(i:number)=>{
  const who=solo||online?0:i,device=using[who],f=families[who]
  if(device==='touch')return ''
  const keys=prompts(i&&!solo?1:0,device,f),key=(n:number,label:string)=>' &nbsp; '+keys[n]+' '+label
  return '<span style="color:'+colors[online?seat:i]+'">'+nameTag(online?heroes[seat].name:heroes[i].name)+key(0,'Move')+key(1,m.gear>=2?'Jump ×2':'Jump')+key(2,m.arena?'Shoot':'Use')+(m.gear?key(3,'Dash'):'')+(m.gear>=3?key(4,'Ward'):'')+(m.arena?key(5,'Drop'):'')+'</span>'
 }
 controls=()=>{
  const device=using[0],f=families[0]
  const extra=device==='touch'?'':'<span>'+(device==='pad'?glyph(`${f}_rb`,spoken(`${f}_rb`)):glyph('tab','Tab'))+' Switch · Hold '+(device==='pad'?glyph(`${f}_x`,spoken(`${f}_x`)):cap(bindings[0].attack[0]))+' for both shrines or drums</span>'
  $('keys').innerHTML=solo?instructions(seat)+extra:instructions(0)+(online?'':instructions(1))
  if(device==='touch'&&phase==='play'){
   const keys:Key[]=[{bit:JUMP,label:'Jump',icon:'jump'},m.arena?{bit:USE,label:'Fire',icon:'fire'}:{bit:USE,label:'Use',icon:'use'}]
   if(m.gear)keys.push({bit:DASH,label:'Dash',icon:'dash'})
   if(m.gear>=3)keys.push({bit:WARD,label:'Ward',icon:'ward'})
   if(m.arena)keys.push({bit:DROP,label:'Drop',icon:'drop'})
   const kit=(i:number):Kit=>({color:colors[i],keys})
   showTouch(solo?[{...kit(seat),swap:()=>switchCourier()}]:online?[kit(seat)]:using[1]==='pad'?[kit(0)]:[kit(0),kit(1)])
  }
  else hideTouch()
 }
 controls()
 switchCourier=()=>{seat=1-seat;release();controls()}
 if(!m.race&&!m.arena)save('last2',String(state.level))
 music()
}
function reset(){
 if(phase!=='play')return
 if(online)send({type:'vote'})
 else{restart(state,true);release()}
}
$('reset').onclick=reset
$('quit').onclick=()=>{
 if(phase==='battle'){arena.quit();return}
 if(phase==='quest'){quest.askLeave();return}
 modal('quit',notice('leave','Leave map?','<p>Your best times and gear are saved on this device.</p>',btn('exit','Leave game','action')+btn('stay','Keep playing')))
 $('stay').onclick=close;$('exit').onclick=()=>home()
}
function won(ready:boolean[]=[]){
 const n=state.level,m=maps[n],next=nextMap(n),rank=tier(n,state.t),drawn=state.winner===2
 const good=!m.race||!online||drawn||seat===state.winner
 let unlock=''
 if(phase!=='won'){
  sfx('win');party=good
  if(!m.arena&&good&&(m.race||unlocked()>=m.gear)&&(!best(n)||best(n)>state.t))save('best2-'+n,String(state.t))
  if(!m.race&&!m.arena){
   if(unlocked()<m.gear)unlock='Practice · gear on loan'
   save('last2',String(next))
   if((n+1)%3===0&&n<11&&m.gear===unlocked()){
    save('earned'+(m.gear+1),'yes');unlock='Unlocked · '+tools[m.gear+1]
   }
  }
 }
 phase='won'
 const message=online&&ready[seat]?'Waiting for partner…':m.arena?'Next arena':m.race?'Next race':n===21?'Play again':'Next chamber'
 const title=m.race||m.arena?(drawn?'Tie':nameTag(heroes[state.winner].name)+' wins'):n===21?'Archives clear':'Chamber clear'
 const speaker=m.race||m.arena?(drawn?-1:state.winner):(n+state.attempt)%2
 const voice=speaker<0?null:champion(speaker,heroes[speaker].skin)
 const quip=voice?'<p class="quip">'+portrait(speaker,heroes[speaker].skin)+'<span>“'+cheers[voice.id][(n+state.attempt+speaker)%2]+'”<b>' +nameTag(heroes[speaker].name)+'</b></span></p>':''
 const cast=drawn||(!m.race&&!m.arena)?[0,1]:[state.winner]
 const body='<div class="v-page"><div class="v-cast">'+cast.map(i=>look(codeOf(i,heroes[i].skin),'full')).join('')+'</div><div class="v-text"><p class="v-map">'+m.name+'</p><h2>'+title+'</h2><div class="rank '+(m.arena?'':rank.toLowerCase())+'">'+(m.arena?score(state,0)+'  —  '+score(state,1):rank+' · '+clock(state.t))+'</div><p>'+(m.arena?nameTag(heroes[0].name)+' vs '+nameTag(heroes[1].name)+' · '+clock(state.t):m.race?'Winning time':(m.legs?m.legs.length+' rooms cleared':'Seals '+seals(state)+' / 2')+' &nbsp; · &nbsp; Attempts '+state.attempt)+'</p>'+quip+'<div id="reward">'+unlock+'</div></div></div><div class="w-acts">'+btn('end','Leave game','action')+(!online||!seat?btn('again',m.arena||m.race?'Rematch':'Replay chamber','action'):'')+btn('next',message)+'</div>'
 if(dialogType==='won'&&$('next')?.textContent===translate(message))return
 const reward=$('reward')?.textContent
 modal('won',body,'win mid')
 if(reward)$('reward').textContent=reward
 if(party&&prefs.motion){
  pop(panel.querySelector<HTMLElement>('.rank')!)
  void burst(panel,drawn?['#ffe298','#fff6d9']:['#ffe298','#fff6d9',colors[0],colors[1]],rank==='Diamond'||!!m.arena)
 }
 party=false
 $('next').onclick=()=>{if(online)send({type:'ready'});else{state=fresh(next);begin()}}
 if($('again'))$('again').onclick=()=>{if(online)send({type:'select',level:n});else{state=fresh(n);begin()}}
 $('end').onclick=()=>home()
}

function join(value=''){
 modal('join',joining({title:'Join room',art:'join',back:'cancel',form:'form',who:[0,3],note:'Enter the code from your partner.',go:btn('enter','Join room'),
  field:'<input class="field" id="code" aria-label="Room code" required autocomplete="off" placeholder="Room code" maxlength="12">'}),'win')
 const field=$('code') as HTMLInputElement;field.value=value;field.focus()
 $('cancel').onclick=()=>home()
 $('form').onsubmit=e=>{e.preventDefault();id=field.value.toUpperCase().replace(/[^A-Z0-9]/g,'');connect('join')}
}
$('join').onclick=()=>storyTab?quest.openOnline('join'):modeName==='arena'?arena.open('join'):join()
$('host').onclick=()=>storyTab?quest.openOnline('create'):modeName==='arena'?arena.open('create'):connect('create')
function lobby(ready:boolean[]){
 phase='lobby'
 if(dialogType==='hero'||dialogType==='book')return
 const paired=ready.length===2
 const label=ready[seat]?'Ready ✓  ·  Undo':paired?'Ready up':'Waiting for partner…'
 const players=[0,1].map(i=>'<div class="o-seat '+(ready[i]?'ready':i<ready.length?'':'open')+'" data-side="'+i+'">'+look(codeOf(i,heroes[i].skin),'full')+'<div><b>'+nameTag(heroes[i].name)+(i===seat?' · You':'')+'</b><span>'+heroName(i,heroes[i].skin)+', '+champion(i,heroes[i].skin).title+'</span><em>'+(ready[i]?'Ready':i<ready.length?'Connected':'Open seat')+'</em></div></div>').join('<i class="o-vs" aria-hidden="true"></i>')
 if(dialogType==='lobby'&&panel.dataset.players===players&&$('ready').textContent===translate(label)&&panel.dataset.level===String(state.level))return
 panel.dataset.level=String(state.level);panel.dataset.players=players
 modal('lobby',frame({title:maps[state.level].arena?'Private arena':maps[state.level].race?'Private race':'Private room',art:maps[state.level].arena?'classic':maps[state.level].race?'race':'adventure',sub:'Online multiplayer',back:back('leave','Leave room'),side:'<span class="code">'+id+'</span>'+(!paired?btn('copy','Copy invite link','action'):''),
  body:'<div class="o-page"><div class="o-pair" id="pair">'+players+'</div><section class="lv"><div class="map-select"><label><small>'+modeTitles[modeOf(state.level)]+'</small>'+(seat?'<strong>'+numberOf(state.level)+' · '+maps[state.level].name+'</strong>':choose(state.level))+'</label></div><div id="meta">'+mapDetails(state.level)+'</div></section></div>',
  foot:btn('edit','Change courier','action')+btn('ready',label)}),'win')
 const edit=()=>{
  modal('hero',frame({title:'Your courier',art:'solo',back:back('keep'),body:'<div class="l-page one">'+editor(seat,hero(seat))+'</div>',foot:btn('saveHero','Save courier')}),'win setup')
  editEvents(seat,edit)
  $('keep').onclick=()=>{close();lobby(ready)}
  $('saveHero').onclick=()=>{saveHero(seat);send({type:'hero',hero:heroes[seat]});close();lobby(ready)}
 }
 $('edit').onclick=edit
 if($('copy'))$('copy').onclick=async()=>{
  if(inviteOrigin===location.origin&&['127.0.0.1','localhost'].includes(location.hostname))return toast('No public link found. Share the room code with your friend.')
  const url=inviteOrigin+'/#'+id
  try{await navigator.clipboard.writeText(url);$('copy').textContent='Link copied ✓'}catch{window.prompt(translate('Copy this invitation'),url)}
 }
 if(!seat)($('level') as HTMLSelectElement).onchange=e=>send({type:'select',level:Number((e.target as HTMLSelectElement).value)})
 ;($('ready') as HTMLButtonElement).disabled=!paired
 $('ready').onclick=()=>send({type:'ready'})
 $('leave').onclick=()=>home()
}
let smoothX=0,smoothY=0
let jitter=0,seq=0,pending:number[][]=[],batch:number[][]=[],historyFrames:{at:number,s:State}[]=[]
let authoritative:State|null=null
function send(data:Record<string,unknown>){
 if(socket?.readyState===1)socket.send(JSON.stringify({...data,epoch:lastEpoch}))
}
function waiting(message:string){
 modal('wait',notice('online',message,'',btn('leave','Leave room','action')))
 $('leave').onclick=()=>home()
}
function connect(type:string){
 online=true;phase='link';waiting(type==='resume'?'Reconnecting…':'Connecting…')
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play')
 socket=ws
 ws.onopen=()=>send({type,version:3,id,token,level:groups[modeName][0],hero:hero(type==='create'?0:1)})
 ws.onclose=e=>{
  if(socket!==ws)return
  if(e.code===4001)return home('This seat opened in another tab.')
  if(token&&retries<12){
   const delay=Math.min(5000,500*2**retries++);phase='link';waiting('Reconnecting…')
   setTimeout(()=>{if(socket===ws)connect('resume')},delay)
  }else home('Connection lost. Check your network and try again.')
 }
 ws.onmessage=e=>{
  if(socket!==ws)return
  const raw=JSON.parse(e.data),d=Array.isArray(raw)?decode(raw):raw
  if(d.type==='error')return home(d.reason)
  if(d.type==='time'){rtt=Math.round(performance.now()-d.at);return}
  if(d.type==='ping'){ping={...d,at:performance.now()};return}
  if(d.type==='seat'){
   inviteOrigin=d.publicOrigin||location.origin;seat=d.seat;id=d.id;token=d.token;retries=0
   send({type:'time',at:performance.now()})
   remember(JSON.stringify({token,id}));history.replaceState(null,'',location.pathname)
   return
  }
  if(d.type!=='state')return
  const s:State=d.s,old=authoritative,before=state.p[seat]
  if(d.heroes)heroes=[0,1].map(i=>profile(i,d.heroes[i]))
  if(!s.count&&s.t===0&&maps[s.level].race)ping=null
  const changed=s.epoch!==lastEpoch||phase!==d.phase
  if(changed){lastEpoch=s.epoch;seq=0;batch=[];pending=[];historyFrames=[];jitter=smoothX=smoothY=0;release()}
  state=predictCopy(s);authoritative=s
  if(d.phase==='away'){phase='away';waiting('Partner offline · '+Math.max(d.left,0)+'s');return}
  if(d.phase==='lobby')return lobby(d.ready)
  if(d.phase==='won')return won(d.ready)
  if(phase!=='play')begin()
  if(!changed&&old)effects(old,s)
  hasCP=d.cp
  if(d.votes.some(Boolean))toast(d.votes[seat]?'Restart requested. Waiting for partner…':'Partner wants to restart. Press R to accept.',600)
  const now=performance.now()
  const previous=historyFrames.at(-1)
  if(previous)jitter=.88*jitter+.12*Math.min(80,Math.abs(now-previous.at-1000/30))
  historyFrames.push({at:now,s})
  if(historyFrames.length>12)historyFrames.shift()
  // Reconcile against the authoritative step, then replay unacknowledged input.
  pending=pending.filter(([n])=>n>d.ack[seat]).slice(-90)
  if(!s.dead)for(const [,mask] of pending){
   if(state.dead||state.epoch!==s.epoch)break
   tick(state,seat?[0,mask]:[mask,0])
  }
  // Ease small authoritative corrections without delaying local input or teleports.
  const after=state.p[seat]
  if(!changed&&!after.down&&!before.down&&!state.dead&&s.epoch===state.epoch){
   const dx=before.x-after.x+smoothX,dy=before.y-after.y+smoothY
   smoothX=Math.abs(dx)<13?dx:0
   smoothY=!after.ground&&Math.abs(dy)<13?dy:0
  }else smoothX=smoothY=0
 }
}
setInterval(()=>{if(online&&token&&phase!=='link')send({type:'time',at:performance.now()})},2000)
function effects(previous:State,s:State){
 const cue:Sfx|''=(s.dead&&!previous.dead)||s.p.some((p,i)=>p.down&&!previous.p[i].down)?'hurt'
 :previous.p[0].el!==s.p[0].el?'swap'
 :s.p.some((p,i)=>p.dash&&!previous.p[i].dash)?'dash'
 :s.p.some((p,i)=>p.ward&&!previous.p[i].ward)?'ward'
 :seals(s)>seals(previous)?'seal'
 :s.p.some((p,i)=>p.v<0&&previous.p[i].ground&&!p.ground)?'jump'
 :Object.keys(s.flags).some(k=>s.flags[k]&&!previous.flags[k])?'device':''
 if(cue)sfx(cue)
}
function point(x:number,y:number){
 if(online)send({type:'ping',x,y})
 else ping={x,y,at:performance.now(),seat}
}
const canvas=document.querySelector<HTMLCanvasElement>('#game canvas')!
// A click on the game points, unless the left button is bound to an action.
canvas.onclick=e=>{if(phase==='battle'||owner('Mouse0'))return;const b=canvas.getBoundingClientRect();point((e.clientX-b.left)*1280/b.width,(e.clientY-b.top)*720/b.height)}
let switchCourier=()=>{},controls=()=>{}
// Phones and tablets. The layout goes back to the desktop one when a touch-screen laptop is played with keys again.
const coarse=matchMedia('(pointer:coarse)').matches
function handheld(){
 const on=coarse||using[0]==='touch'
 if(on===document.body.classList.contains('handheld'))return
 document.body.classList.toggle('handheld',on);dock(false)
 document.body.classList.toggle('full-off',!document.fullscreenEnabled)
 $('local').innerHTML=icon('pad')+(on?'Same screen':'Same keyboard')
}
function dock(open:boolean){
 document.body.classList.toggle('dock',open);$('menu').ariaExpanded=String(open)
}
$('menu').onclick=()=>dock(!document.body.classList.contains('dock'))
document.addEventListener('pointerdown',e=>{if(!(e.target as Element).closest?.('#menu,.tool'))dock(false)},true)
$('tune').onclick=()=>arena.setup()
// The bars of a phone's browser take a quarter of a picture that is small already. Play asks for the whole screen and
// for the long side. Browsers that cannot do it refuse, and so does this page once a player has left fullscreen.
let windowed=false,immersed=false
function immerse(){
 if(!coarse||windowed||document.fullscreenElement||Math.min(screen.width,screen.height)>600)return
 const turn=()=>(screen.orientation as ScreenOrientation&{lock?:(o:string)=>Promise<void>})?.lock?.('landscape').catch(()=>{})
 void document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>{immersed=true;void turn()}).catch(()=>{})
}
document.addEventListener('fullscreenchange',()=>{if(immersed&&!document.fullscreenElement){immersed=false;windowed=true}})
document.addEventListener('gesturestart',e=>{if(document.body.classList.contains('playing'))e.preventDefault()})
// Names read out for a glyph: keys by their letter, controller buttons by their printed label.
const spoken=(g:Glyph)=>({left:'Left arrow',right:'Right arrow',up:'Up arrow',down:'Down arrow',shift:'Right Shift',tab:'Tab',space:'Space',esc:'Escape',x_move:'Left stick',p_move:'Left stick',x_a:'A',x_b:'B',x_x:'X',x_y:'Y',x_lb:'LB',x_rb:'RB',x_start:'Menu',x_back:'View',p_a:'Cross',p_b:'Circle',p_x:'Square',p_y:'Triangle',p_lb:'L1',p_rb:'R1',p_start:'Options',p_back:'Create'} as Record<string,string>)[g]||g.toUpperCase()
// A key or mouse button as a prompt: Kenney's drawing when the pack has one, a mouse with the button lit,
// or a plain keycap that carries the key's name.
const pics:Record<string,Glyph>={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',ShiftLeft:'shift',ShiftRight:'shift',Space:'space'}
const said:Record<string,string>={ArrowLeft:'Left arrow',ArrowRight:'Right arrow',ArrowUp:'Up arrow',ArrowDown:'Down arrow'}
const lit=['M30 10Q20 11 20 24v2h10Z','M28 12h8v13h-8Z','M34 10Q44 11 44 24v2H34Z','M9 31h6v12H9Z','M9 16h6v12H9Z']
function cap(code:string){
 const name=label(code),spoke=said[code]||name,pic=pics[code]||(name.length===1?name.toLowerCase():'')
 if(code.startsWith('Mouse'))return '<svg class="glyph" viewBox="0 0 64 64" role="img" aria-label="'+spoke+'"><path fill="none" stroke="currentColor" stroke-width="4" d="M32 8Q46 8 46 24V40Q46 56 32 56T18 40V24Q18 8 32 8ZM18 28H46M32 8V28"/><path fill="currentColor" d="'+lit[Number(code[5])]+'"/></svg>'
 return drawn(pic)?glyph(pic,spoke):'<kbd class="cap"><b>'+esc(name)+'</b></kbd>'
}
// One row of the key bar: move, jump, attack, roll, spell, trade and the ability, on a controller or on one player's keys.
const prompts=(set:number,device:Device,f:Family)=>device==='pad'?(['move','a','x','b','y','lb','rb'] as const).map(k=>glyph(`${f}_${k}`,spoken(`${f}_${k}`))):['<bdi dir="ltr">'+cap(bindings[set].left[0])+cap(bindings[set].right[0])+'</bdi>',...actions.slice(2).map(a=>cap(bindings[set][a][0]))]
// A key by name on a small keycap. The four arrows are drawn, so they look alike in every font.
const turns:Record<string,number>={ArrowLeft:0,ArrowUp:90,ArrowRight:180,ArrowDown:270}
const keycap=(code:string)=>'<kbd>'+(code in turns?icon('back').replace('<svg','<svg style="rotate:'+turns[code]+'deg"')+'<span class="spoken">'+said[code]+'</span>':esc(label(code)))+'</kbd>'
// Key names in running text: one player's key, or both players' keys for the same action.
const kbd=(i:number,a:Action)=>keycap(bindings[i][a][0])
const both=(a:Action,join=' / ')=>'<bdi dir="ltr">'+kbd(0,a)+join+kbd(1,a)+'</bdi>'
// Letters are named as the player's own keyboard prints them, where the browser can tell.
void (navigator as Navigator&{keyboard?:{getLayoutMap?:()=>Promise<Iterable<[string,string]>>}}).keyboard?.getLayoutMap?.().then(keys=>{
 setLayout(keys)
 if(phase==='play'||phase==='quest')controls()
}).catch(()=>{})
watch(()=>{
 document.body.classList.toggle('pad',using.includes('pad'));handheld()
 if(phase==='play'||phase==='quest')controls()
})
if(coarse)used(0,'touch')
window.addEventListener('touchstart',()=>used(0,'touch'),{passive:true})
// One player holding every device: single player and online. The ability bit (128) is Story mode's alone:
// classic play masks it off before a step or a message to the server.
const mine=()=>mask(0)|mask(1)|padBits(0)|fingers()
const inPlay=()=>(phase==='play'||phase==='quest')&&!panel.open
// Exactly the bound codes are play keys. The device goes to the player whose binding it is.
// Shortcuts of the browser (Ctrl or the system key held) are left to the browser.
window.onkeydown=e=>{
 if(phase==='battle'&&!panel.open){
  if(e.code==='Escape'){e.preventDefault();arena.quit()}
  if(e.code==='KeyH'&&!e.repeat)arena.help()
  return
 }
 if(!inPlay())return
 const who=e.ctrlKey||e.metaKey?null:owner(e.code)
 const press=()=>{
  if(!who)return
  e.preventDefault();held.add(e.code);if(!e.repeat)taps.add(e.code)
  used(who.player,'keys')
 }
 if(phase==='quest'){
  if(e.code==='Escape'){e.preventDefault();quest.askLeave()}
  else if(e.code==='KeyH'&&!e.repeat)help()
  else press()
  return
 }
 if(solo&&e.code==='Tab'){e.preventDefault();if(!e.repeat)switchCourier();return}
 if(e.code==='Escape'){e.preventDefault();$('quit').click();return}
 if(e.code==='KeyH'&&!e.repeat)help()
 // Classic play has no ability, so the ability's key (Q at first) keeps its old meaning here: point.
 // R and Q only restart and point while they are not bound to something classic play uses.
 const free=!e.repeat&&(!who||who.action==='ability')
 if(e.code==='KeyR'&&free)reset()
 if(e.code==='KeyQ'&&free)point(state.p[seat].x,state.p[seat].y-115)
 press()
}
window.onkeyup=e=>{held.delete(e.code)}
// Bound mouse buttons are held keys while the press lands on the game picture. Unbound buttons keep their normal use,
// and so do the buttons around the picture.
canvas.addEventListener('mousedown',e=>{
 const code='Mouse'+e.button,who=owner(code)
 if(!who||!inPlay()||pointerKind!=='mouse')return
 e.preventDefault();held.add(code);taps.add(code);used(who.player,'keys')
})
window.addEventListener('mouseup',e=>{held.delete('Mouse'+e.button)})
// A release the page never saw (outside the window, or under a menu) is noticed on the next move.
window.addEventListener('mousemove',e=>{if(held.size)[1,4,2,8,16].forEach((bit,n)=>{if(!(e.buttons&bit))held.delete('Mouse'+n)})})
// A bound button gives up what the browser would do with it over the game: the menu, middle-click scrolling, back and forward.
for(const type of ['contextmenu','auxclick','mouseup'] as const)canvas.addEventListener(type,e=>{if(inPlay()&&e.button&&owner('Mouse'+e.button))e.preventDefault()})
window.onblur=release
panel.oncancel=e=>{
 e.preventDefault()
 if(dialogType==='arena-look'){options();return}
 if(dialogType.startsWith('arena-')&&arena.active()){arena.exit();return}
 if(dialogType==='controls'){if(listening)heard('Nothing changed.');else bindsBack()}
 else if(dialogType==='book')shut()
 else if(dialogType.startsWith('q')&&dialogType!=='quit'){
  // Story mode screens: the stall and the leave question close, the camp and the ending stay, the rest go home.
  if(dialogType==='qshop'||dialogType==='qquit')close()
  else if(dialogType!=='qmap'&&dialogType!=='qend')quest.leave()
 }
 else if(dialogType==='practice')$('pr-ok').click()
 else if(dialogType==='quit'||dialogType==='help'||dialogType==='settings'||dialogType==='hero')close()
 else if(dialogType!=='won')home()
}
// Controller presses outside play: walk the focusable controls in order, confirm, cancel and turn pages.
function steer(now:number){
 for(const key of presses(now)){
  if((phase==='play'||phase==='quest'||phase==='battle')&&!panel.open){
   if(key==='start')$('quit').click()
   else if(phase==='quest'||phase==='battle')continue
   else if(key==='back')reset()
   else if(key==='switch'&&solo)switchCourier()
   continue
  }
  if(key==='switch')continue
  // A slot that listens waits for a key or the mouse. A controller can only call it off.
  if(hearing()){if(key==='cancel'||key==='back'||key==='start'){ui('back');heard('Nothing changed.')};continue}
  if(key==='start'){if(dialogType==='quit'){ui('back');close()};continue}
  if(key==='cancel'||key==='back'){if(panel.open){ui('back');panel.dispatchEvent(new Event('cancel',{cancelable:true}))};continue}
  // On the main screen the play dock comes first, then the couriers, the Chronicle and the corner tools.
  const items=(panel.open?[panel]:[document.querySelector<HTMLElement>('.play-options')!,$('cast'),$('chronicle'),document.querySelector('header')!]).flatMap(zone=>zone.matches('button')?[zone]:[...zone.querySelectorAll<HTMLElement>('button,select,input,a[href]')]).filter(e=>e.tabIndex>=0&&!e.closest('[hidden]')&&!(e as HTMLButtonElement).disabled&&e.getClientRects().length>0)
  const at=items.indexOf(document.activeElement as HTMLElement),el=items[at]
  // A jump press that lands just as a dialog opens must not press its first button.
  if(key==='ok'&&now-opened<450)continue
  if(key==='ok'){
   if(dialogType==='book'&&!el)advance()
   else if(el)el.click()
   else items[0]?.focus()
   continue
  }
  const side=key==='left'?-1:key==='right'?1:0
  if(side&&dialogType==='book'){if(arabic?side<0:side>0)advance();else retreat();continue}
  if(side&&el instanceof HTMLInputElement&&el.type==='range'){
   el.value=String(Number(el.value)+side*5);el.dispatchEvent(new Event('input',{bubbles:true}));continue
  }
  if(side&&el instanceof HTMLSelectElement){
   const choices=[...el.options],next=choices[choices.indexOf(el.selectedOptions[0])+(arabic?-side:side)]
   if(next){el.value=next.value;el.dispatchEvent(new Event('change',{bubbles:true}));ui('move')}
   continue
  }
  if(!items.length)continue
  const step=side&&arabic?-side:key==='up'||key==='left'?-1:1
  items[at<0?(step>0?0:items.length-1):(at+step+items.length)%items.length].focus({focusVisible:true} as FocusOptions)
  ui('move')
 }
}
let lastTime=performance.now(),acc=0,frameStart=0,frames=0,fps=0
function animate(now:number){
 const delta=Math.max(0,now-lastTime)
 acc=Math.min(100,acc+delta);lastTime=now
 if(live&&panel.open)live(prefs.motion?now/1000:1.3,delta)
 if(panel.open)paintLooks(panel,now,prefs.motion)
 if(!$('home').hidden)paintCrowd(now/1000,prefs.motion&&!panel.open&&!reducedMotion.matches)
 steer(now)
 if(prefs.stats){
  frames++
  if(now-frameStart>=1000){fps=Math.round(frames*1000/(now-frameStart));frames=0;frameStart=now}
 }
 if(phase==='quest'||phase==='battle'){
  if(phase==='battle')arena.frame(now,delta)
  else{quest.frame(now,delta);spent()}
  $('fps').hidden=!prefs.stats
  if(prefs.stats)putText($('fps'),fps?fps+' FPS':'Measuring FPS')
 }else if(phase==='play'){
  while(acc>=1000/60){
   acc-=1000/60
   if(online){
    if(pending.length>240){socket?.close();break}
    const m=mine()&127,f=[++seq,m]
    batch.push(f);pending.push(f)
    if(batch.length===2||m!==state.p[seat].last){send({type:'input',batch});batch=[]}
    if(!state.dead&&state.epoch===lastEpoch)tick(state,seat?[0,m]:[m,0])
   }else if(!panel.open){
    const prev=muted||!prefs.master||!prefs.effects?null:predictCopy(state)
    if(solo){
     const input=mine()&127
     const other=device(state,1-seat)
     const assist=other?.k==='swap'||(other?.k==='dial'&&scene(state).puzzle==='sync')?input&USE:0
     tick(state,seat?[assist,input]:[input,assist])
    }else tick(state,[(mask(0)|padBits(0)|fingers())&127,(mask(1)|padBits(1)|fingers(1))&127])
    if(prev)effects(prev,state)
    if(state.finish===30){won();break}
   }
   spent()
  }
  let visible=state
  if(online&&authoritative){
   const a=authoritative,other=1-seat
   visible={...a,p:[...a.p]}
   if(!a.dead&&!state.dead&&a.epoch===state.epoch){
    const local=state.p[seat],decay=Math.exp(-delta/32)
    smoothX*=decay;smoothY*=decay
    visible.p[seat]={...local,x:local.x+smoothX,y:local.y+(local.ground?0:smoothY),el:a.p[seat].el}
    if(scene(a).arena)visible.bolts=[...a.bolts.filter(b=>b[0]!==seat),...state.bolts.filter(b=>b[0]===seat)]
   }
   const time=now-Math.min(100,43+2.5*jitter)
   const j=historyFrames.findIndex(f=>f.at>=time)
   if(j===0)visible.p[other]=historyFrames[0].s.p[other]
   if(j>0){
    const l=historyFrames[j-1],r=historyFrames[j],p=l.s.p[other],q=r.s.p[other]
    const mix=(time-l.at)/Math.max(1,r.at-l.at)
    visible.p[other]={...q,x:p.x+(q.x-p.x)*mix,y:p.y+(q.y-p.y)*mix}
    if(p.down||q.down||Math.abs(p.x-q.x)>60)visible.p[other]=q
   }
  }
  draw(visible,seat,online,ping,now,heroes,prefs,solo)
  peek(canvas,visible.p.map(p=>[p.x,p.y-24]))
  const m=scene(visible),legs=maps[visible.level].legs,f=visible.flags
  if(legs){
   const title=m.name+'  ·  Room '+(visible.part+1)+' / '+legs.length
   putText($('title'),title)
  }
  $('fps').hidden=!prefs.stats
  if(prefs.stats)putText($('fps'),fps?fps+' FPS':'Measuring FPS')
  const label=(online?names[visible.p[seat].el]+' · '+(rtt||'<1')+' ms  /  ':'')+(m.arena?
   clock(Math.max(0,7200-visible.t))+'  ·  '+score(visible,0)+'  —  '+score(visible,1):
   clock(visible.t)+'  ·  '+tier(visible.level,visible.t)+'  ·  '+((online?hasCP:visible.checkpoint)||visible.part?'◆ ':'')+(m.race?m.laps?'Laps  '+(f.lap0||0)+' / '+m.laps+'   ·   '+(f.lap1||0)+' / '+m.laps:'Race':'✦ '+seals(visible)+'/2')+'  ·  Try '+visible.attempt)
  putText($('stat'),label)
 }
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
// Story mode hands the page these few things and runs itself from there.
const questKeys=(players:number)=>{
 const row=(i:number)=>{
  const who=players>1?i:0,device=using[who]
  if(device==='touch')return ''
  const keys=prompts(i,device,families[who])
  return '<span>'+['Move','Jump','Attack','Roll','Spell','Trade','Ability'].map((label,n)=>' &nbsp; '+keys[n]+' '+label).join('')+'</span>'
 }
 $('keys').innerHTML=row(0)+(players>1?row(1):'')
 if(using[0]==='touch'){
  const keys:Key[]=[{bit:JUMP,label:'Jump',icon:'jump'},{bit:USE,label:'Attack',icon:'attack'},{bit:DASH,label:'Roll',icon:'dash'},
   {bit:SKILL,label:'Ability',icon:'star'},{bit:WARD,label:'Spell',icon:'ward'},{bit:DROP,label:'Use',icon:'use'}]
  const kit={color:'#ffd98a',keys}
  showTouch(players>1&&using[1]!=='pad'?[kit,{...kit,color:'#8cf3ea'}]:[kit])
 }else hideTouch()
}
let questPlayers=1
const thumbed=(i:number)=>using[0]==='touch'&&using[i]!=='pad'
quest.setup({modal,close,open:()=>panel.open,dialog:()=>dialogType,toast,btn,read,save,canvas:document.querySelector<HTMLCanvasElement>('#game canvas')!,motion:()=>prefs.motion,
 masks:()=>[mask(0)|padBits(0)|fingers(),mask(1)|padBits(1)|fingers(1),mine()],
 offer:(i,act,spell)=>{offer(DROP,act,'',i);offer(WARD,spell,'',i)},
 show:(chapter,title,players)=>{
  phase='quest';questPlayers=players;lastTime=performance.now()
  document.body.classList.add('playing','questing');$('home').hidden=true;$('game').hidden=false
  $('chapter').textContent=chapter;$('title').textContent=title
  share(players<2);if(players>1&&using[1]==='touch')using[1]='keys'
  controls=()=>questKeys(questPlayers);controls();immerse()
 },
 stat:text=>{putText($('stat'),text)},
 home:message=>{document.body.classList.remove('questing');home(message)},
 actKey:i=>thumbed(i)?'':using[i]==='pad'?spoken(`${families[i]}_lb`):keyFor(i,DROP),
 skillKey:i=>thumbed(i)?'':using[i]==='pad'?spoken(`${families[i]}_rb`):keyFor(i,SKILL)})
arena=setupArena({modal,close,home,toast,canvas,prefs,music,
 show:()=>{
  phase='battle';lastTime=performance.now()
  document.body.classList.add('playing','battling');$('home').hidden=true;$('game').hidden=false
  hideTouch();music();immerse()
 },
 classic:kind=>{if(kind==='local')localSetup(false);else if(kind==='create')connect('create');else join(kind)}
})
const follow=()=>{
 if(phase!=='home'||location.hash.length<2)return
 const code=location.hash.slice(1)
 if(code.startsWith('arena-')){
  mode('arena')
  if(!arena.resume())arena.open('join',code.slice(6))
  return
 }
 if(code.startsWith('story-'))quest.openOnline('join',code.slice(6).toUpperCase().replace(/[^A-Z0-9]/g,''));else join(code)
}
window.addEventListener('hashchange',follow)
if(location.hash.length>1)follow()
else try{
 const cached=JSON.parse(sessionStorage.getItem('tide-room')||'null')
 if(cached?.token){token=cached.token;id=cached.id;connect('resume')}
}catch{}

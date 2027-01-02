import {arabic,displayName} from '../i18n/index.ts'
// Pim's stall as an inventory. On the left stands the champion with hearts, purse and three equipment slots; on the
// right are Pim's wares, one cell each, and a strip that tells what the chosen ware does and sells it.
// The rules stay in sim.ts: this screen only asks `blocked` and `price`, and buys through the function it is given.
import {hero} from '../heroes.ts'
import {goods,heroName,heroTint,heroWho,kits,spellName,pimHello,type Good} from './story.ts'
import {blocked,price,HEARTS,type S,type P} from './sim.ts'
import type {Shell} from './client.ts'
import {back,frame as layout} from '../ui/window.ts'

// state() is asked again on every repaint: an online game swaps its state for a fresh copy many times a second.
export type Stall={shell:Shell,i:number,name:string,net:boolean,state:()=>S|null|undefined,buy:(k:number)=>void}

const svg=(box:string,body:string,cls='')=>'<svg'+(cls?' class="'+cls+'"':'')+' viewBox="'+box+'" aria-hidden="true">'+body+'</svg>'
const heart=svg('0 0 7 6','<path d="M1 0h2v1h1v-1h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-2h1z"/><path class="shine" d="M1 1h1v1h-1z"/>','heart')
const coin='<i class="coin" aria-hidden="true"></i>'
// One small sign per weapon kind, in the order of `kits`: knives, hammer, staff, wand, cutlass.
const stroke=' fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"'
const wood=' fill="none" stroke="#c79a62" stroke-width="1.6" stroke-linecap="square"'
const weapons=[
 '<path d="M2 13L5 10"'+wood+'/><path d="M4.5 10.5L12 3L9 9.5Z" fill="currentColor"/><path d="M8 14L10.5 11.5"'+wood+'/><path d="M10 12L15 7.5L13.5 12.5Z" fill="currentColor"/>',
 '<path d="M3.5 13.5L9 8"'+wood+'/><path d="M7 3.5L10.5 1.5L14.5 6L11 8.5Z" fill="currentColor" stroke="#0a0f24" stroke-width=".6"/>',
 '<path d="M3 14L9.5 6.5"'+wood+'/><circle cx="11" cy="5" r="2.6" fill="currentColor"/><path d="M11 .8V1.8M15.2 5H14.2M14 2L13.3 2.7M8 2L8.7 2.7M14 8L13.3 7.3"'+stroke+'/>',
 '<path d="M3 14L8.5 8"'+wood+'/><circle cx="10.8" cy="5.4" r="3"'+stroke+'/><circle cx="9.8" cy="4.4" r=".8" fill="#fff"/><circle cx="14" cy="10" r="1" fill="currentColor"/>',
 '<path d="M2.5 13.5L5 11"'+wood+'/><path d="M3.5 9.5L6.5 12.5"'+stroke+'/><path d="M5.5 10.5Q8 4 14 2Q13 8.5 6.5 11.5Z" fill="currentColor"/>']
const rune=svg('0 0 16 16','<path d="M8 2L13 8L8 14L3 8Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/>')
const pic=(id:string,cls='')=>'<img'+(cls?' class="'+cls+'"':'')+' src="/quest/item-'+id+'.png" alt="" draggable="false">'
const roman=['I','II','III']
// Whether a ware is already carried, so the cell can say so. Whether it may be bought is always `blocked`'s answer.
const owned=(p:P,g:Good)=>g.id==='tonic'?p.hp>=HEARTS:g.id==='edge'?p.pow>=3:g.id==='quick'?!!p.quick:!!g.spell&&p.sp===g.spell
const kind=(g:Good)=>g.spell?'Spell':g.id==='tonic'?(arabic?'علاج':'Tonic'):'Upgrade'

export function openStall(o:Stall){
 const {shell,i}=o
 const first=o.state(),p0=first?.p[i]
 if(!first||!p0)return
 const [seat,skin]=heroWho[p0.h]
 shell.modal('qshop',layout({title:'Pim’s stall',art:'shop',sub:'Pim the Peddler',back:back('qback','Back to the road'),body:'<div class="st-page" style="--element:'+heroTint[p0.h]+'">'+
  '<div class="pim"><img class="pimpic" src="/quest/pim.png" alt="" draggable="false"><p>“'+pimHello[first.lv%pimHello.length]+'”</p></div>'+
  '<section class="kit" aria-label="Your champion">'+
   '<div class="niche"><canvas id="qchamp" width="264" height="246" aria-hidden="true"></canvas></div>'+
   '<div class="me"><b class="who" id="qwho" translate="no" dir="auto"></b><span class="hearts" id="qhearts" role="img">'+heart.repeat(HEARTS)+'</span><span class="purse" id="qpurse">'+coin+'<b></b><em> coins</em></span></div>'+
   '<ul class="slots">'+
    '<li class="slot" id="qslot0"><span class="cell">'+svg('0 0 16 16',weapons[kits[p0.h].kind]||weapons[0])+'</span><span class="what"><small>Weapon</small><b></b></span><span class="pips" role="img"><i></i><i></i><i></i></span></li>'+
    '<li class="slot" id="qslot1"><span class="cell">'+pic('quick')+'</span><span class="what"><small>Gloves</small><b></b></span></li>'+
    '<li class="slot" id="qslot2"><span class="cell"></span><span class="what"><small>Spell</small><b></b></span></li>'+
   '</ul></section>'+
  '<section class="wares" aria-label="Pim’s wares"><h3>Pim’s wares</h3>'+
   '<ul class="goods">'+goods.map((g,k)=>'<li><button class="ware" data-k="'+k+'">'+pic(g.id)+'<span class="fee"></span><span class="mark" aria-hidden="true"></span></button></li>').join('')+
    // Empty sockets fill the last row of five, so the wares read as an inventory grid.
    '<li class="blank" aria-hidden="true"></li>'.repeat((5-goods.length%5)%5)+'</ul>'+
   '<div class="detail"><span class="cell" id="qpic"></span><div class="about"><b id="qname"></b><p id="qtext"></p><p id="qnote"></p></div>'+
   '<div class="deal"><span class="cost" id="qcost"></span>'+shell.btn('qbuy','Buy')+'</div></div>'+
  '</section></div>'}),'win stall')

 const $=<T extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<T>('.stall '+q)!
 const cells=[...document.querySelectorAll<HTMLButtonElement>('.stall .ware')],buyBtn=$<HTMLButtonElement>('#qbuy'),cv=$<HTMLCanvasElement>('#qchamp'),c=cv.getContext('2d')!
 // A picture that fails to load gives way to a plain sign.
 document.querySelectorAll<HTMLImageElement>('.stall img:not(.pimpic)').forEach(img=>img.onerror=()=>img.outerHTML=rune)
 const pimPic=$<HTMLImageElement>('.pimpic');pimPic.onerror=()=>{pimPic.hidden=true}

 // sel is the chosen ware; armed is the one chosen by a press or by focus, which a second press buys.
 let sel=0,armed=-1,was=-1,dwell=0,last='',hop=-1e9,dirty=true,old:number[]|null=null
 const calm=matchMedia('(prefers-reduced-motion:reduce)')
 const moving=()=>shell.motion()&&!calm.matches
 const pop=(el:Element|null)=>{if(!el)return;el.classList.remove('pop');void (el as HTMLElement).offsetWidth;el.classList.add('pop')}

 function sync(){
  const s=o.state(),p=s?.p[i]
  if(!s||!p){if(shell.dialog()==='qshop')shell.close();return}
  const why=goods.map(g=>blocked(s,i,g))
  const sig=[p.hp,p.pow,p.quick,p.sp,p.coins,sel,why.join('|')].join()
  if(sig===last)return
  last=sig;dirty=true
  // The champion and what they carry.
  $('#qwho').textContent=displayName(o.name||heroName[p.h])
  const hearts=$('#qhearts');hearts.setAttribute('aria-label',p.hp+' of '+HEARTS+' hearts')
  ;[...hearts.children].forEach((h,k)=>h.classList.toggle('on',k<p.hp))
  $('#qpurse b').textContent=String(p.coins)
  const [w,q,sp]=[0,1,2].map(k=>$('#qslot'+k)),spell=goods.find(g=>g.spell&&g.spell===p.sp)
  w.classList.add('full');w.querySelector('b')!.textContent=kits[p.h].weapon
  const pips=w.querySelector('.pips')!;pips.setAttribute('aria-label','Sharpened '+p.pow+' of 3')
  ;[...pips.children].forEach((d,k)=>d.classList.toggle('on',k<p.pow))
  q.classList.toggle('full',!!p.quick);q.querySelector('b')!.textContent=p.quick?'Quick hands':'No gloves'
  sp.classList.toggle('full',!!p.sp);sp.querySelector('b')!.textContent=p.sp?spellName[p.sp]:'No spell'
  const cell=sp.querySelector('.cell')!,want=p.sp?spell?spell.id:'?':''
  if(cell.getAttribute('data-id')!==want){
   cell.setAttribute('data-id',want);cell.innerHTML=spell?pic(spell.id):rune
   const img=cell.querySelector('img');if(img)img.onerror=()=>img.outerHTML=rune
  }
  // Pim's wares.
  cells.forEach((b,k)=>{
   const g=goods[k],has=owned(p,g),state=!why[k]?'can':has?'owned':why[k]==='Not enough coins.'?'poor':'shut',cost=price(p,g)
   b.className='ware '+state
   if(k===sel)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')
   b.querySelector('.fee')!.innerHTML=has?(g.id==='tonic'?'Full':g.id==='edge'?'Max':'Yours'):coin+cost
   b.setAttribute('aria-label',g.name+'. '+g.text+' '+(has?why[k]||'Already yours.':cost+' coins.'+(why[k]?' '+why[k]:'')))
  })
  // The chosen ware.
  const g=goods[sel],has=owned(p,g),cost=price(p,g),stop=why[sel]
  const face=$('#qpic')
  if(face.getAttribute('data-id')!==g.id){
   face.setAttribute('data-id',g.id);face.innerHTML=pic(g.id)
   const img=face.querySelector('img')!;img.onerror=()=>img.outerHTML=rune
  }
  $('#qname').innerHTML=g.name+(g.id==='edge'&&p.pow<3?' '+roman[p.pow]:'')+'<i>'+kind(g)+'</i>'
  // The label beside the name already says what kind of ware this is.
  $('#qtext').textContent=g.text.replace(/^Spell\. /,'')
  const note=$('#qnote')
  note.textContent=stop==='Not enough coins.'?'You need '+(cost-p.coins)+' more coins.':stop?stop:g.spell&&p.sp?'Replaces '+spellName[p.sp]+'.':g.id==='edge'&&p.pow?'Now at level '+roman[p.pow-1]+'.':''
  note.className=stop?has?'have':'stop':''
  const tag=$('#qcost');tag.innerHTML=has?'':coin+'<b>'+cost+'</b>';tag.className='cost'+(stop&&!has?' short':'')
  buyBtn.disabled=!!stop
  buyBtn.innerHTML=stop?stop.replace(/\.$/,''):'Buy'
  buyBtn.setAttribute('aria-label',stop?g.name+'. '+stop:'Buy '+g.name+' for '+cost+' coins')
  // A disabled button cannot hold focus for a controller: hand it back to the cell.
  if(stop&&document.activeElement===buyBtn)cells[sel].focus()
  // Show what a purchase changed.
  const now=[p.hp,p.pow,p.quick,p.sp,p.coins]
  if(old){
   if(now[0]>old[0])pop(hearts.children[now[0]-1])
   if(now[1]>old[1]){pop(pips.children[now[1]-1]);pop(w)}
   if(now[2]>old[2])pop(q)
   if(now[3]!==old[3]&&now[3])pop(sp)
   if(now[4]!==old[4]){
    pop($('#qpurse'))
    if(now[4]<old[4]&&moving()){
     const gone=document.createElement('i');gone.className='spent';gone.textContent='−'+(old[4]-now[4]);gone.setAttribute('aria-hidden','true')
     $('#qpurse').append(gone);setTimeout(()=>gone.remove(),900)
    }
   }
   if(now[0]>old[0]||now[1]>old[1]||now[2]>old[2]||now[3]!==old[3]){hop=performance.now();pop($('.niche'))}
  }
  old=now
 }
 const choose=(k:number)=>{if(k!==sel){sel=k;sync()}}
 function purchase(k:number){
  const s=o.state()
  choose(k)
  if(!s||blocked(s,i,goods[k])){pop($('.deal'));return}
  o.buy(k)
  // Online the server answers a moment later; the frame loop below also watches for it.
  if(o.net)setTimeout(()=>{if(cv.isConnected)sync()},260);else sync()
 }
 cells.forEach((b,k)=>{
  b.onpointerenter=e=>{if(e.pointerType==='mouse'){clearTimeout(dwell);dwell=window.setTimeout(()=>choose(k),110)}}
  b.onpointerleave=()=>clearTimeout(dwell)
  b.onpointerdown=()=>{was=armed}
  b.onfocus=()=>{armed=k;choose(k)}
  // A press from the keyboard or a controller buys the focused ware. A pointer chooses first and buys on the second press.
  b.onclick=e=>{
   clearTimeout(dwell)
   if(e.detail===0||was===k)purchase(k)
   else{armed=k;choose(k)}
   was=armed
  }
  b.onkeydown=e=>{
   const step=({ArrowLeft:arabic?1:-1,ArrowRight:arabic?-1:1,ArrowUp:-2,ArrowDown:2} as Record<string,number>)[e.key]
   if(!step)return
   e.preventDefault()
   // Up and down move by one row of the grid as it is laid out now.
   const cols=cells.filter(x=>x.offsetTop===cells[0].offsetTop).length
   const to=k+(Math.abs(step)===2?Math.sign(step)*cols:step),lastRow=Math.floor((cells.length-1)/cols)*cols
   // Down from the last row leaves the grid for the Buy button.
   if(step===2&&k>=lastRow){(buyBtn.disabled?$('#qback'):buyBtn).focus();return}
   cells[Math.max(0,Math.min(cells.length-1,to))].focus()
  }
 })
 buyBtn.onclick=()=>purchase(sel)
 buyBtn.onkeydown=e=>{if(e.key==='ArrowUp'||e.key===(arabic?'ArrowRight':'ArrowLeft')){e.preventDefault();cells[sel].focus()}}
 $('#qback').onclick=()=>shell.close()

 // The champion stands in the niche and breathes; a purchase makes them hop. The loop ends when the stall closes.
 function draw(now:number){
  const t=moving()?now/1000:0,k=(now-hop)/420,up=k<1&&moving()?Math.sin(k*Math.PI):0
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height)
  c.setTransform(3,0,0,3,cv.width/2,cv.height-24-Math.round(up*8)*3)
  hero(c,seat,skin,seat,t,up?{ground:false,v:(k-.5)*-12}:{})
 }
 let n=0
 function frame(now:number){
  if(!cv.isConnected||shell.dialog()!=='qshop')return
  requestAnimationFrame(frame)
  if(++n%8===0)sync()
  if(moving()||dirty||now-hop<500){draw(now);dirty=false}
 }
 sync();draw(performance.now());requestAnimationFrame(frame)
}

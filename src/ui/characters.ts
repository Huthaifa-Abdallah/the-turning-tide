import {displayName} from '../i18n/index.ts'
import {heroNames,type Profile} from '../maps.ts'
import {colors,names} from '../sim.ts'
import {champOf,CHAMPIONS,codeOf,OUTFITS,outfitOf,wardrobes} from '../cast.ts'
import {greet,look} from './looks.ts'
import {champion,courts} from '../lore.ts'

// A head and shoulders out of the sheet that crowd.ts paints at the start: champions across, outfits down.
export const bust=(code:number)=>'<i aria-hidden="true" class="portrait" style="background-position:'+champOf(code)*100/(CHAMPIONS-1)+'% '+outfitOf(code)*100/(OUTFITS-1)+'%"></i>'
export const portrait=(i:number,j:number)=>bust(codeOf(i,j))
export const chips=(list:string[])=>'<ul class="chips">'+list.map(v=>'<li>'+v+'</li>').join('')+'</ul>'
// Name, title, one line of character and trait chips for the chosen champion.
export const selected=(i:number,j:number)=>{
 const ch=champion(i,j)
 return '<strong class="chosen">'+ch.name+' <em>'+ch.title+'</em></strong><p>'+ch.line+'</p>'+chips(ch.traits)
}
const radio=(name:string)=>document.querySelector<HTMLInputElement>('input[name='+name+']:checked')
// Place on the side + 4 × outfit, as cast.ts says.
export const picked=(i:number)=>Number(radio('skin'+i)!.value)+4*Number(radio('wear'+i)?.value||0)
const card=(i:number,name:string,value:number,on:boolean,skin:number,text:string)=>'<label class="hero c-card" data-side="'+i+'"><input type="radio" name="'+name+i+'" value="'+value+'" '+(on?'checked':'')+'>'+look(codeOf(i,skin))+'<span>'+text+'</span></label>'
const closet=(i:number,skin:number)=>wardrobes[champOf(codeOf(i,skin))].map((v,k)=>card(i,'wear',k,k===skin>>2,skin%4+4*k,v)).join('')
// main.ts wires the events, since reading a story leaves the window and comes back.
export function editor(i:number,a:Profile){
 return '<fieldset class="ed" data-side="'+i+'"><legend>'+names[i]+' courier · '+courts[i]+'</legend>'+
  '<div class="c-stage" id="stage'+i+'">'+look(codeOf(i,a.skin),'full')+'<label class="c-name">Codename<input class="name" dir="auto" id="nickname'+i+'" aria-label="'+names[i]+' codename" maxlength="12" autocomplete="off" value="'+displayName(a.name)+'"></label></div>'+
  '<div class="c-pick"><h3>Champion</h3><div class="heroes c-cards">'+heroNames[i].map((v,j)=>card(i,'skin',j,j===a.skin%4,j===a.skin%4?a.skin:j,v)).join('')+'</div>'+
  '<h3>Outfit</h3><div class="c-cards wear" id="wears'+i+'">'+closet(i,a.skin)+'</div>'+
  '<div class="c-tale"><div id="chosen'+i+'">'+selected(i,a.skin)+'</div><button type="button" class="edit" id="story'+i+'">Read their story</button></div></div></fieldset>'
}
// Shows what was just chosen: the figure on the stage, the cards and, for another champion, their own outfits.
export function dressed(i:number,other:boolean){
 if(other)document.getElementById('wears'+i)!.innerHTML=closet(i,Number(radio('skin'+i)!.value))
 const skin=picked(i),code=String(codeOf(i,skin))
 document.querySelector<HTMLElement>('#stage'+i+' .look')!.dataset.look=code
 document.querySelectorAll<HTMLInputElement>('input[name=skin'+i+']').forEach((v,j)=>{v.parentElement!.querySelector<HTMLElement>('.look')!.dataset.look=v.checked?code:String(codeOf(i,j))})
 if(other)document.getElementById('chosen'+i)!.innerHTML=selected(i,skin)
 greet(Number(code))
}

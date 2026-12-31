import {displayName} from '../i18n/index.ts'
import {heroNames,type Profile} from '../maps.ts'
import {colors,names} from '../sim.ts'
import {champion,courts} from '../lore.ts'

export const portrait=(i:number,j:number)=>'<i aria-hidden="true" class="portrait" style="background-position:'+j*50+'% '+i*100+'%"></i>'
export const stagePortrait=(side:number,skin:number)=>'<i class="lineup-art">'+portrait(side,skin)+'<canvas class="lineup-sprite" data-side="'+side+'" data-skin="'+skin+'" width="240" height="184" aria-hidden="true"></canvas></i>'
export const chips=(list:string[])=>'<ul class="chips">'+list.map(v=>'<li>'+v+'</li>').join('')+'</ul>'
// Name, title, one line of character and trait chips for the chosen champion.
export const selected=(i:number,j:number)=>{
 const ch=champion(i,j)
 return '<strong class="chosen">'+ch.name+' <em>'+ch.title+'</em></strong><p>'+ch.line+'</p>'+chips(ch.traits)
}
export const picked=(i:number)=>Number(document.querySelector<HTMLInputElement>('input[name=skin'+i+']:checked')!.value)
// main.ts wires the events and paints the #mini preview, since both need the open dialog and the Chronicle.
export function editor(i:number,a:Profile){
 return '<fieldset style="--element:'+colors[i]+'"><legend>'+names[i]+' courier · '+courts[i]+'</legend><div class="heroes">'+heroNames[i].map((v,j)=>'<label class="hero"><input type="radio" name="skin'+i+'" value="'+j+'" '+(j===a.skin?'checked':'')+'><span><i class="hero-art">'+stagePortrait(i,j)+'</i>'+v+'</span></label>').join('')+'</div><div class="bio"><canvas class="mini" id="mini'+i+'" width="184" height="184" aria-hidden="true"></canvas><div><div id="chosen'+i+'">'+selected(i,a.skin)+'</div><button class="edit" id="story'+i+'">Read their story</button></div></div><label class="codename">Codename<input class="name" dir="auto" id="nickname'+i+'" aria-label="'+names[i]+' codename" maxlength="12" value="'+displayName(a.name)+'"></label></fieldset>'
}

import {heroNames,type Profile} from '../maps.ts'
import {colors,names} from '../sim.ts'
const $=(id:string)=>document.getElementById(id)!

const portraits=[['Ember fox','Forge knight','Sun mage'],['Tidal sprite','Reef corsair','Frost queen']]
export const portrait=(i:number,j:number)=>'<i aria-hidden="true" class="portrait" style="background-position:'+j*50+'% '+i*100+'%"></i>'
const selected=(i:number,j:number)=>heroNames[i][j]+' · '+portraits[i][j]
export function editor(i:number,a:Profile){
 return '<fieldset style="--element:'+colors[i]+'"><legend>'+names[i]+' courier</legend><div class="heroes">'+heroNames[i].map((v,j)=>'<label class="hero"><input type="radio" name="skin'+i+'" value="'+j+'" '+(j===a.skin?'checked':'')+'><span>'+portrait(i,j)+v+'</span></label>').join('')+'</div><strong class="chosen" id="chosen'+i+'">'+selected(i,a.skin)+'</strong><label class="codename">Codename<input class="name" id="nickname'+i+'" aria-label="'+names[i]+' codename" maxlength="12" value="'+a.name+'"></label></fieldset>'
}
export function editEvents(i:number){
 document.querySelectorAll<HTMLInputElement>('input[name=skin'+i+']').forEach(input=>input.onchange=()=>{
  const name=$('nickname'+i) as HTMLInputElement
  $('chosen'+i).textContent=selected(i,Number(input.value))
  if(heroNames[i].includes(name.value)||!name.value)name.value=heroNames[i][Number(input.value)]
 })
}

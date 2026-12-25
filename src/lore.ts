// The single home for the game's story: who the six champions are and every word of the Chronicle.
// Text stays here as data, never painted into art, so it can be edited or translated in one place.
import type {Pose} from './heroes.ts'
export type Who=[seat:number,skin:number]
export type Champion={
 id:string,name:string,title:string,who:Who,role:string,home:string,motto:string,line:string,
 nature:string,traits:string[],attire:string,aura:string,keepsake:string,bonds:[string,string][]
}
export const courts=['Ember Court','Tide Choir']
export const champions:Champion[][]=[[
 {id:'cinder',name:'Cinder',title:'the Ember Fox',who:[0,0],role:'First-leg courier',home:'Brass Foundry · the last lantern post',
  motto:'If I’m late, it’s because I took the scenic jump.',
  line:'A foundling of the last lantern post. The fastest paws in the Ember Court, and never once on time.',
  nature:'She was born the year the steam lifted, so nobody ever taught her to fear water. She treats the whole valley as a racetrack and every rule as a dare.',
  traits:['Playful','Fearless','Never on time'],
  attire:'A flame-eared fox hood stitched with ember swirls, gold tassels and a bell that has never once helped her sneak. A red courier’s scarf twice her height, and a tail that burns brighter when she is excited.',
  aura:'Sparks jump from her ears and tail. Stand close enough and your lantern lights itself.',
  keepsake:'The lantern from the post where she was found.',
  bonds:[['Ripple','Best friend, racing rival and partner in every bad idea.'],['Vulcan','Her teacher. He pretends she doesn’t make him laugh.']]},
 {id:'vulcan',name:'Vulcan',title:'the Forge Knight',who:[0,1],role:'Warden of the pact',home:'Brass Foundry · the cold anvil',
  motto:'I broke this valley once. I will not watch it break again.',
  line:'The general who boiled a fleet, and is now the pact’s most stubborn guardian.',
  nature:'He speaks rarely and never raises his voice. He was the war’s unbroken general, and he guards the peace harder than he ever fought for victory.',
  traits:['Stern','Loyal','Quietly sorry'],
  attire:'Crimson forge-plate edged in gold, layered shoulder guards still warm from the anvil, and a horned helm crowned with a living flame. A core of molten brass burns on his chest. On his back hangs the hammer he swore never to swing in anger again.',
  aura:'The air shimmers around him. Cinders climb from his shoulders and his eyes glow like a furnace door left ajar.',
  keepsake:'A scorched plank from the Kingfisher. He has never told Marina.',
  bonds:[['Marina','The captain whose ship he sank, and now his partner on the Turning.'],['Cinder','His student, his headache and his hope.']]},
 {id:'sol',name:'Sol',title:'the Sun Mage',who:[0,2],role:'Court astronomer',home:'Moonspire · the east observatory',
  motto:'I was right about the moon. I am usually right. It is a burden.',
  line:'The astronomer who counted the fading moon, then wrote to the enemy about it.',
  nature:'He is vain about his hat, his handwriting and his sums, in that order. Under the smugness is the only member of the Ember Court who was brave enough to ask the other side for help.',
  traits:['Smug','Brilliant','Secretly sentimental'],
  attire:'Sun-gold robes hemmed with orbit lines, and a violet hat so wide it has its own weather, pinned with a star he says fell for him personally. His staff carries a captive sunbeam.',
  aura:'Three small suns circle him in a slow orbit. They speed up when he is pleased with himself, which is often.',
  keepsake:'A three-word letter he claims to have lost.',
  bonds:[['Glacier','His pen-friend across a war, and co-author of the pact.'],['Marina','The only captain he ever trusted with his post.']]}
],[
 {id:'ripple',name:'Ripple',title:'the Tidal Sprite',who:[1,0],role:'Spring-bearer',home:'Sunken Gardens · the lily pools',
  motto:'I’m not hiding. I’m observing. From behind this.',
  line:'Born from the last drop of the nine-day rain. Scared of everything except fire.',
  nature:'He startles at forges, tall strangers and his own echo. He is also the only spirit in the valley who has never once thought of fire as an enemy.',
  traits:['Shy','Curious','Braver than he knows'],
  attire:'A raindrop hood that curls at the tip, painted with tide swirls. A cloak three sizes too big, with sleeves he hides his hands in, clasped by a pearl that holds the last drop of the nine-day rain.',
  aura:'Bubbles drift up around him, and the ground ripples where he stands, even on dry stone.',
  keepsake:'A bailing bucket from the Kingfisher’s rowboat.',
  bonds:[['Cinder','The fox who asked him to race, not what he was.'],['Marina','She found him in a tide pool and still calls him “cargo”.']]},
 {id:'marina',name:'Marina',title:'the Reef Corsair',who:[1,1],role:'Tide-runner, on her own terms',home:'The Rift · wherever she drops anchor',
  motto:'Rules are just tides. Learn the timing and you can walk right through.',
  line:'A shipless captain who smuggled the letters that ended the war.',
  nature:'She grins at danger and haggles with everyone. She lost her ship and her taste for orders on the same day, and found something worth carrying by accident.',
  traits:['Sly','Daring','Soft where it counts'],
  attire:'A storm-blue captain’s coat with gold buttons and tails cut like a swallow’s wing. A tricorn pinned with a ship’s wheel, a shell charm for luck, reef-fins for ears and a gold monocle she absolutely does not need.',
  aura:'A ribbon of living tide coils around her boots and follows her like a loyal eel.',
  keepsake:'The Kingfisher’s wheel-pin, and a bundle of letters that were never hers.',
  bonds:[['Vulcan','Old enemy, reluctant partner. She saves him a seat.'],['Ripple','Her “cargo”. She would lose a second ship for him.']]},
 {id:'glacier',name:'Glacier',title:'the Frost Queen',who:[1,2],role:'Oracle of the high ice',home:'Moonspire · the frozen stair',
  motto:'I have seen how this ends. Walk with me anyway.',
  line:'The oracle who froze a battle mid-charge and gave the valley its first quiet night.',
  nature:'She is calm, kind and impossible to argue with, because she has usually seen the argument already. Stopping the war took nearly all her cold, and she has never regretted it.',
  traits:['Serene','Far-sighted','Gently stubborn'],
  attire:'A crown of living ice that grows a new spire each winter, a veil of glacier-silk hair, and a gown hemmed with frost that never melts. The snowflake at her collar is the first one that fell on the night of the Stillness.',
  aura:'Snow falls around her in any weather, slowly, and only upward when she is thinking.',
  keepsake:'A letter sealed with a gold star, full of terrible arithmetic.',
  bonds:[['Sol','The enemy who wrote to her, and the one future she did not foresee.'],['Vulcan','The general she stopped, and the first to thank her.']]}
]]
export const champion=(seat:number,skin:number)=>champions[seat][skin]
const ids:Record<string,Who>={}
for(const side of champions)for(const ch of side)ids[ch.id]=ch.who
export const whoIs=(id:string):Who=>ids[id]

// Optional painted art for a profile card, keyed by champion id, for example {cinder:'/art/cinder.png'}.
// A card without an entry shows the champion drawn in code. ART.md has the prompts.
export const painted:Record<string,string>={}

// A line for the results screen, spoken by whoever carried the day.
export const cheers:Record<string,string[]>={
 cinder:['Told you the scenic jump was faster!','Again! Again! What? I was nearly on time.'],
 vulcan:['Steady hands. Well carried.','The gate holds. So do we.'],
 sol:['Precisely as I calculated. Mostly.','You may applaud. I certainly am.'],
 ripple:['W-we did it? We did it!','That wasn’t scary at all. Much.'],
 marina:['Smooth as a smuggler’s tide.','Not bad, cargo. Not bad at all.'],
 glacier:['I saw this ending. It is still lovely.','Well walked, both of you.']
}

// A panel is a small stage: a backdrop, some weather and props, a cast, a caption and speech.
export type Actor={who:string,x:number,s?:number,face?:number,up?:number,traded?:boolean,fade?:number,pose?:Pose}
export type Say={who:string,text:string,x:number,y:number,tail?:number}
export type Panel={
 id:string,span:number,bg:string,at?:[number,number,number],tint?:string,floor?:string,
 fx?:string[],props?:[string,number,number?][],cast?:Actor[],text:string,text2?:string,say?:Say[]
}
export type Chapter={id:string,title:string,kicker:string,who?:Who,panels:Panel[]}
const run:Pose={dx:1},leap:Pose={ground:false,v:-6},dash:Pose={dx:1,dash:8}
export const chapters:Chapter[]=[
 {id:'prologue',title:'The Long Steam',kicker:'Prologue',panels:[
  {id:'pro-1',span:12,bg:'split',floor:'none',fx:['keepers'],
   text:'Long ago the Moonspire valley had two keepers. The Ember Court tended the great forges. The Tide Choir tended the thousand springs.'},
  {id:'pro-2',span:7,bg:'sea',at:[.5,.5,1.25],tint:'#5a0f2470',fx:['armies','clash','embers'],
   cast:[{who:'vulcan',x:.3,s:1.93},{who:'marina',x:.7,s:1.93,face:-1}],
   text:'Each was certain the valley could have only one. So they went to war, and kept at it long after anyone remembered why.'},
  {id:'pro-3',span:5,bg:'spire',at:[.36,.3,1.5],tint:'#39405a66',floor:'none',fx:['steam3'],
   text:'Wherever flame met wave, steam rose. Year by year it thickened, until it swallowed the moon. They called it the Long Steam.'},
  {id:'pro-4',span:5,bg:'garden',at:[.3,.6,1.5],tint:'#4a556699',fx:['steam1','rain'],props:[['deadlantern',.72]],
   text:'Under it the gardens drowned and the forges went cold. Both sides were winning a valley nobody could live in.'},
  {id:'pro-5',span:7,bg:'sea',at:[.5,.45,1.3],tint:'#9fd8ff55',floor:'ice',fx:['armies','frozen','snow'],
   cast:[{who:'glacier',x:.5,s:2.1,pose:{ward:49}}],
   say:[{who:'glacier',text:'Enough.',x:58,y:14,tail:-1}],
   text:'On the last night a young oracle walked out between the armies and froze the battle mid-charge. For the first time in an age, the valley was quiet.'},
  {id:'pro-6',span:12,bg:'valley',at:[.62,.22,1.25],tint:'#ffd98a1c',fx:['rays'],props:[['shrine',.5]],
   cast:[{who:'vulcan',x:.2,s:1.85},{who:'sol',x:.38,s:1.93},{who:'glacier',x:.62,s:1.93,face:-1},{who:'marina',x:.8,s:1.85,face:-1}],
   text:'In that silence both sides finally saw it: fire alone leaves ash, and water alone leaves ice.',
   text2:'So they swore the Turning. At every turn of the tide, one courier of flame and one of wave carry the valley’s light together, each trusted with the other’s power.'}
 ]},
 {id:'cinder',title:'The First to Cross',kicker:'Chapter I',who:[0,0],panels:[
  {id:'cin-1',span:7,bg:'forge',at:[.55,.6,1.25],props:[['lantern',.16]],
   cast:[{who:'cinder',x:.6,s:2.1,pose:dash}],
   say:[{who:'cinder',text:'Too slow!',x:69,y:20,tail:-1}],
   text:'Cinder was born the year the steam lifted, a foundling left on the steps of the last lantern post. She grew up carrying the messages nobody else was fast enough for.'},
  {id:'cin-2',span:5,bg:'forge',at:[.2,.55,1.5],fx:['embers'],
   cast:[{who:'vulcan',x:.28,s:2.1},{who:'cinder',x:.79,s:1.93,face:-1,up:22,pose:leap}],
   say:[{who:'vulcan',text:'Again. Slower.',x:40,y:5,tail:-1}],
   text:'Old Vulcan trained her himself. He taught her to hold a flame steady. He never managed to teach her to hold still.'},
  {id:'cin-3',span:5,bg:'garden',at:[.72,.62,1.6],props:[['barrel',.76]],
   cast:[{who:'ripple',x:.75,s:1.76,face:-1,up:26},{who:'cinder',x:.24,s:2.02}],
   say:[{who:'ripple',text:'…are you going to boil me?',x:63,y:6,tail:1}],
   text:'One evening she chased a firefly across the old front line, the first of her court to cross it unarmed. On the far bank, something small was hiding in a rain barrel.'},
  {id:'cin-4',span:7,bg:'valley',at:[.66,.2,1.3],tint:'#ffd98a14',
   cast:[{who:'ripple',x:.4,s:2.02,pose:run},{who:'cinder',x:.62,s:2.1,pose:run}],
   say:[{who:'cinder',text:'Race you to the moon!',x:70,y:16,tail:-1}],
   text:'She came home with wet paws and a best friend. Now she runs the first leg of every Turning, and she has still never been on time.'}
 ]},
 {id:'ripple',title:'The Last Raindrop',kicker:'Chapter II',who:[1,0],panels:[
  {id:'rip-1',span:5,bg:'garden',at:[.5,.55,1.4],tint:'#6fb6d833',fx:['rain2'],props:[['puddle',.5]],
   cast:[{who:'ripple',x:.5,s:2.02}],
   text:'When the Long Steam finally broke, it fell as rain for nine days. In the last drop of the last shower, something opened its eyes.'},
  {id:'rip-2',span:7,bg:'garden',at:[.75,.6,1.4],fx:['rain'],
   cast:[{who:'marina',x:.34,s:2.1},{who:'ripple',x:.66,s:1.68,face:-1}],
   say:[{who:'marina',text:'Fine. But you’re bailing the boat.',x:43,y:6,tail:-1}],
   text:'Captain Marina found him shivering in a tide pool and, to her great annoyance, could not make herself leave him there.'},
  {id:'rip-3',span:7,bg:'forge',at:[.45,.55,1.3],fx:['embers'],props:[['pillar',.3]],
   cast:[{who:'ripple',x:.22,s:1.93},{who:'vulcan',x:.74,s:2.18,fade:.8}],
   say:[{who:'ripple',text:'Eep.',x:14,y:24,tail:1}],
   text:'Ripple is frightened of loud forges, tall strangers and his own echo. He is also the only spirit in the valley who has never thought of fire as an enemy.'},
  {id:'rip-4',span:5,bg:'valley',at:[.7,.22,1.4],
   cast:[{who:'ripple',x:.3,s:1.93,pose:run},{who:'cinder',x:.74,s:2.02,pose:dash}],
   say:[{who:'ripple',text:'W-wait for me!',x:39,y:5,tail:-1}],
   text:'The elders said a sprite that timid could never carry the spring. Then a fox in a red scarf asked him to race. He has not stopped running since.'}
 ]},
 {id:'vulcan',title:'The Weight of the Hammer',kicker:'Chapter III',who:[0,1],panels:[
  {id:'vul-1',span:7,bg:'forge',at:[.6,.5,1.2],tint:'#7a141e66',fx:['armyfire','embers','steam1'],
   cast:[{who:'vulcan',x:.56,s:2.27}],
   text:'In the war, Vulcan was the Ember Court’s unbroken general. Where his hammer fell, rivers turned to cloud.'},
  {id:'vul-2',span:5,bg:'sea',at:[.5,.6,1.5],tint:'#b9c4d655',fx:['ships','steam2'],
   cast:[{who:'vulcan',x:.2,s:1.51}],
   text:'At the Battle of the Reef he boiled a whole fleet out from under its crews. It was his greatest victory. It is the one thing he would unmake.'},
  {id:'vul-3',span:5,bg:'sea',at:[.5,.45,1.3],tint:'#9fd8ff55',floor:'ice',fx:['frozen','snow'],
   cast:[{who:'vulcan',x:.22,s:2.02},{who:'glacier',x:.82,s:2.02,face:-1}],
   say:[{who:'vulcan',text:'Then let it end with me.',x:33,y:2,tail:-1}],
   text:'When the oracle’s frost stopped his last charge, he was the first to lay his weapon down. He has guarded the pact ever since.'},
  {id:'vul-4',span:7,bg:'garden',at:[.5,.6,1.3],
   cast:[{who:'vulcan',x:.36,s:2.1,pose:run},{who:'marina',x:.62,s:2.1,pose:run}],
   say:[{who:'marina',text:'You’re late, tin-head.',x:70,y:16,tail:-1}],
   text:'Now he trains the young couriers, mends the pact gates, and walks the Turning beside the captain whose ship he sank. Neither of them mentions it. Both of them always turn up.'}
 ]},
 {id:'marina',title:'Letters Under the Tide',kicker:'Chapter IV',who:[1,1],panels:[
  {id:'mar-1',span:5,bg:'sea',at:[.5,.6,1.5],tint:'#b9c4d640',fx:['kingfisher','steam1'],
   cast:[{who:'marina',x:.26,s:2.02}],
   text:'Captain Marina lost the Kingfisher at the Battle of the Reef, and her taste for orders with it. She turned smuggler: salt, lamp oil, anything the war made scarce.'},
  {id:'mar-2',span:7,bg:'spire',at:[.5,.45,1.2],fx:['mail'],
   cast:[{who:'sol',x:.1,s:1.43,fade:.85},{who:'marina',x:.5,s:2.18},{who:'glacier',x:.9,s:1.43,face:-1,fade:.85}],
   say:[{who:'marina',text:'I charge double for treason.',x:58,y:8,tail:-1}],
   text:'Her strangest cargo was paper. A mage on the fire side and an oracle on the high ice were writing to each other, and only one captain was reckless enough to carry the letters.'},
  {id:'mar-3',span:5,bg:'garden',at:[.2,.6,1.5],tint:'#0a143866',props:[['lantern',.74],['letters',.28]],
   cast:[{who:'marina',x:.5,s:2.1}],
   text:'She read every one. Somewhere between the star charts and the pressed snowdrops, she stopped smuggling for coin.'},
  {id:'mar-4',span:7,bg:'valley',at:[.62,.22,1.4],
   cast:[{who:'vulcan',x:.27,s:2.02},{who:'marina',x:.73,s:2.02,face:-1}],
   say:[{who:'vulcan',text:'…Thank you, Captain.',x:35,y:4,tail:-1},{who:'marina',text:'Don’t make it weird.',x:65,y:34,tail:1}],
   text:'Now she walks the Turning with the knight who sank her ship. She has not forgiven him. She has, however, started saving him a seat.'}
 ]},
 {id:'sol',title:'The One Who Counted the Moon',kicker:'Chapter V',who:[0,2],panels:[
  {id:'sol-1',span:7,bg:'spire',at:[.42,.32,1.2],tint:'#39405a4d',fx:['steam1'],props:[['telescope',.66]],
   cast:[{who:'sol',x:.42,s:2.1}],
   text:'Sol was the Ember Court’s astronomer, which in wartime meant nobody listened to him. So he was the only one looking up when the moon began to fade.'},
  {id:'sol-2',span:5,bg:'spire',at:[.7,.4,1.5],props:[['chart',.72]],
   cast:[{who:'sol',x:.3,s:2.1}],
   say:[{who:'sol',text:'I do so hate being right.',x:41,y:2,tail:-1}],
   text:'He measured it for a year. The numbers were cruel. A few more winters of battle-steam, and the valley would never see the sky again.'},
  {id:'sol-3',span:5,bg:'spire',at:[.3,.35,1.3],fx:['mailout'],
   cast:[{who:'sol',x:.26,s:2.02}],
   text:'His own side would not hear it. So he sealed his proof with a gold star and sent it to the one mind across the lines sharp enough to check his sums.'},
  {id:'sol-4',span:7,bg:'forge',at:[.75,.5,1.3],tint:'#2a0f3a55',props:[['lantern',.82],['note',.66]],
   cast:[{who:'sol',x:.42,s:2.18}],
   say:[{who:'glacier',text:'“You are correct.”',x:71,y:10,tail:0}],
   text:'Her reply was three words long, and it began the end of the war. He kept it. He tells everyone he lost it.'}
 ]},
 {id:'glacier',title:'The Stillness',kicker:'Chapter VI',who:[1,2],panels:[
  {id:'gla-1',span:5,bg:'spire',at:[.2,.35,1.5],tint:'#bfe9ff26',floor:'ice',fx:['snow'],
   cast:[{who:'glacier',x:.5,s:2.18}],
   text:'Glacier was raised in the high ice as the Tide Choir’s oracle. She could see every way the war might end. For years, none of them were worth telling.'},
  {id:'gla-2',span:7,bg:'spire',at:[.6,.4,1.2],floor:'ice',fx:['snow','mailin'],
   cast:[{who:'glacier',x:.64,s:2.1,face:-1}],
   say:[{who:'glacier',text:'Oh. There you are.',x:73,y:12,tail:-1}],
   text:'Then a letter came from the enemy, sealed with a gold star and full of terrible arithmetic. It was the first future she had not already seen.'},
  {id:'gla-3',span:7,bg:'sea',at:[.5,.45,1.3],tint:'#9fd8ff66',floor:'ice',fx:['armies','frozen','snow'],
   cast:[{who:'glacier',x:.5,s:2.27,pose:{ward:49}}],
   text:'She could not stop two armies with words. So on the last night she walked between them and froze the moment itself. Every wave and every flame held still.'},
  {id:'gla-4',span:5,bg:'valley',at:[.66,.2,1.4],tint:'#ffd98a14',
   cast:[{who:'sol',x:.24,s:2.02},{who:'glacier',x:.78,s:2.02,face:-1}],
   say:[{who:'sol',text:'Did you foresee this?',x:40,y:1,tail:-1},{who:'glacier',text:'I hoped.',x:61,y:36,tail:1}],
   text:'It took nearly all the cold she had. She still tires easily, and still smiles like someone who knows how the story ends. This time, she likes the ending.'}
 ]},
 {id:'finale',title:'The Turning',kicker:'Epilogue',panels:[
  {id:'fin-1',span:12,bg:'valley',at:[.62,.24,1.15],tint:'#ffd98a1c',fx:['rays'],
   cast:[{who:'vulcan',x:.1,s:1.5},{who:'sol',x:.26,s:1.5},{who:'cinder',x:.42,s:1.5},{who:'ripple',x:.58,s:1.5,face:-1},{who:'glacier',x:.74,s:1.5,face:-1},{who:'marina',x:.9,s:1.5,face:-1}],
   text:'Six couriers. Two elements. One valley that needs both.',
   text2:'The tide is turning. Who will you carry the light with?'}
 ]}
]
// Pages are what the reader turns: a comic page of panels, or a champion's profile card.
export type Page={id:string,chapter:number,panels:Panel[],card?:Who}
export const pages:Page[]=[]
chapters.forEach((ch,n)=>{
 if(ch.id==='prologue'){
  pages.push({id:'prologue-a',chapter:n,panels:ch.panels.slice(0,3)},{id:'prologue-b',chapter:n,panels:ch.panels.slice(3)})
  return
 }
 pages.push({id:ch.id,chapter:n,panels:ch.panels})
 if(ch.who)pages.push({id:ch.id+'-card',chapter:n,panels:[],card:ch.who})
})

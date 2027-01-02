// The single home for the game's story: who the champions are and every word of the Chronicle.
// Text stays here as data, never painted into art, so it can be edited or translated in one place.
import type {Pose} from './heroes.ts'
export type Who=[seat:number,skin:number]
export type Champion={
 id:string,name:string,title:string,who:Who,role:string,home:string,motto:string,line:string,
 nature:string,traits:string[],attire:string,aura:string,keepsake:string,bonds:[string,string][]
}
export const courts=['Ember Court','Tide Choir']
export const champions:Champion[][]=[[
 {id:'cinder',name:'Cinder',title:'the Ember Fox',who:[0,0],role:'First runner',home:'Brass Foundry · the last lantern post',
  motto:'I’m not late. I took the fun way.',
  line:'Found as a baby at the last lantern post. The fastest fox in the Ember Court, and never on time.',
  nature:'She was born the year the steam cleared, so no one taught her to fear water. To her the valley is a race track and every rule is a dare.',
  traits:['Playful','Fearless','Always late'],
  attire:'A fox hood with flame ears, gold trim and a bell. The bell gives her away every time she sneaks. A red scarf twice her height. Her tail burns brighter when she is excited.',
  aura:'Sparks jump from her ears and tail. Stand close and your lantern lights by itself.',
  keepsake:'The lantern from the post where she was found.',
  bonds:[['Ripple','Best friend and racing rival. They share every bad idea.'],['Vulcan','Her teacher. He hides it when she makes him laugh.']]},
 {id:'vulcan',name:'Vulcan',title:'the Forge Knight',who:[0,1],role:'Guard of the pact',home:'Brass Foundry · the cold anvil',
  motto:'I broke this valley once. I will not let it break again.',
  line:'The general who boiled a fleet of ships. Now he guards the peace, and he does not bend.',
  nature:'He speaks little and never shouts. No one beat him in the war. Now he guards the peace harder than he ever fought.',
  traits:['Serious','Loyal','Quietly sorry'],
  attire:'Red forge armour with gold edges, still warm from the anvil. A horned helmet with a living flame on top. Hot brass burns in his chest. On his back hangs his hammer. He swore never to swing it in anger again.',
  aura:'The air around him bends with heat. Sparks rise from his shoulders. His eyes glow like an open furnace.',
  keepsake:'A burnt plank from the Kingfisher. He has never told Marina.',
  bonds:[['Marina','He sank her ship. Now they walk the Turning together.'],['Cinder','His student, his headache and his hope.']]},
 {id:'sol',name:'Sol',title:'the Sun Mage',who:[0,2],role:'Star watcher of the court',home:'Moonspire · the east observatory',
  motto:'I was right about the moon. I am always right. It is hard work.',
  line:'He counted the fading moon. Then he wrote to the enemy about it.',
  nature:'He is proud of his hat, his handwriting and his sums, in that order. But he was the only one in the Ember Court brave enough to ask the other side for help.',
  traits:['Proud','Clever','Soft inside'],
  attire:'Gold robes with star paths sewn on the edge. A purple hat so wide it has its own weather. He says the star pinned on it fell just for him. His staff holds a sunbeam.',
  aura:'Three small suns circle him slowly. They spin faster when he is pleased with himself. That is often.',
  keepsake:'A three-word letter. He says he lost it.',
  bonds:[['Glacier','His pen-friend through the war. They wrote the pact together.'],['Marina','The only captain he trusted with his letters.']]},
 {id:'pyra',name:'Pyra',title:'the Phoenix Dancer',who:[0,3],role:'Lighter of the festival fires',home:'Brass Foundry · the rooftop stage',
  motto:'If you fall, fall beautifully. Then get up.',
  line:'She lost the same duel nine times and danced back up every time. The tenth one she won.',
  nature:'She came to the valley after the war, when people first wanted festivals again. She practises until the lamps go out, then lights them and goes on.',
  traits:['Graceful','Stubborn','Loud laugh'],
  attire:'A crest of five tall feathers and a gold mask shaped like a beak. Her skirt is a row of feathers. Three long plumes trail behind her and never touch the ground when she spins.',
  aura:'Small feathers fall around her and burn out before they land.',
  keepsake:'Nine broken feathers, one for each duel she lost.',
  bonds:[['Cinder','Her loudest fan. She claps in the wrong places.'],['Koi','He beat her nine times. Then he taught her why.']]}
],[
 {id:'ripple',name:'Ripple',title:'the Tidal Sprite',who:[1,0],role:'Carrier of the spring',home:'Sunken Gardens · the lily pools',
  motto:'I’m not hiding. I’m watching. From behind this.',
  line:'Born from the last drop of the nine-day rain. Afraid of everything but fire.',
  nature:'Forges scare him. So do tall strangers and his own echo. But he is the only spirit in the valley who never saw fire as an enemy.',
  traits:['Shy','Curious','Braver than he knows'],
  attire:'A raindrop hood that curls at the tip. A cloak three sizes too big, with sleeves to hide his hands in. The pearl at his neck holds the last drop of the nine-day rain.',
  aura:'Bubbles float up around him. The ground ripples where he stands, even dry stone.',
  keepsake:'A bucket from the Kingfisher’s rowboat.',
  bonds:[['Cinder','The fox who asked him to race. She never asked what he was.'],['Marina','She found him in a tide pool. She still calls him “cargo”.']]},
 {id:'marina',name:'Marina',title:'the Reef Corsair',who:[1,1],role:'Tide runner, by her own rules',home:'The Rift · wherever she drops anchor',
  motto:'Rules are like tides. Learn the timing and you walk right through.',
  line:'A captain with no ship. She carried the letters that ended the war.',
  nature:'She grins at danger and bargains with everyone. She lost her ship and stopped taking orders on the same day. Then she found something worth carrying.',
  traits:['Sly','Bold','Kind where it counts'],
  attire:'A storm-blue captain’s coat with gold buttons. A three-corner hat with a ship’s wheel pin and a lucky shell. Fins for ears. A gold eyeglass she does not need.',
  aura:'A ribbon of living water curls around her boots. It follows her like a loyal pet.',
  keepsake:'The Kingfisher’s wheel pin, and a pack of letters that were never hers.',
  bonds:[['Vulcan','Old enemy. Now her partner. She saves him a seat.'],['Ripple','Her “cargo”. She would lose a second ship for him.']]},
 {id:'glacier',name:'Glacier',title:'the Frost Princess',who:[1,2],role:'Princess and oracle',home:'Moonspire · the frozen stair',
  motto:'I have seen how this ends. Walk with me anyway.',
  line:'Princess of the Tide Choir. She froze the last battle. Now the Rens have taken her.',
  nature:'Calm, kind and hard to argue with. As oracle, she sees what is coming. Freezing the war took almost all her cold. Now the Rens hold her on Mount Hollowhorn, so she cannot join the climb in Story mode.',
  traits:['Calm','Far-seeing','Taken by the Rens'],
  attire:'A crown of living ice that grows a new point each winter. Long pale hair like a veil. A gown with a frost edge that never melts. The snowflake at her collar was the first to fall on the night she froze the war.',
  aura:'Snow falls slowly around her in any weather. When she thinks, it falls upward.',
  keepsake:'A letter sealed with a gold star, full of terrible sums.',
  bonds:[['Sol','The enemy who wrote to her. The one thing she did not see coming.'],['Vulcan','The general she stopped. He was the first to thank her.']]},
 {id:'koi',name:'Koi',title:'the River Angler',who:[1,3],role:'Keeper of the quiet pool',home:'Sunken Gardens · the last bridge',
  motto:'The river is not slow. You are early.',
  line:'He has sat by the same pool for forty years. Nothing has ever moved him from it against his will.',
  nature:'He was fishing when the war started and fishing when it ended. Both armies walked around him. He came to the Turning because someone finally asked him politely.',
  traits:['Patient','Dry humour','Hard to move'],
  attire:'A wide straw hat with one patch and a float on its edge. A coat with the spots of a river carp, cut like a tail at the back. A rope belt and an old gourd.',
  aura:'Two fish made of water swim around him. He says they are on holiday.',
  keepsake:'The hook he has never used. He only likes sitting there.',
  bonds:[['Pyra','A student who would not stay down. He likes that.'],['Ripple','The only one who can sit still beside him.']]}
]]
export const champion=(seat:number,skin:number)=>champions[seat][skin%4]
const ids:Record<string,Who>={}
for(const side of champions)for(const ch of side)ids[ch.id]=ch.who
export const whoIs=(id:string):Who=>ids[id]

// Painted art for a champion, keyed by id, for example {cinder:'/art/cinder.png'}: a full-body cut-out with a
// transparent background. The main screen line-up, profile cards and the courier picker all use it.
// A champion without an entry is drawn in code. ART.md has the prompts.
export const painted:Record<string,string>={}

// A line for the results screen, spoken by whoever carried the day.
export const cheers:Record<string,string[]>={
 cinder:['Told you the fun way was faster!','Again! Again! What? I was almost on time.'],
 vulcan:['Steady hands. Well carried.','The gate holds. So do we.'],
 sol:['Just as I counted. Mostly.','You may clap. I already am.'],
 ripple:['W-we did it? We did it!','That wasn’t scary at all. Much.'],
 marina:['Smooth as a smuggler’s tide.','Not bad, cargo. Not bad at all.'],
 glacier:['I saw this ending. I still love it.','Well walked, both of you.'],
 pyra:['And now we bow!','Once more, with more fire!'],
 koi:['Hm. Good water today.','No hurry. We were always going to arrive.']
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
   text:'Long ago, two peoples kept the valley of Moonspire. The Ember Court kept the great forges. The Tide Choir kept the thousand springs.'},
  {id:'pro-2',span:7,bg:'sea',at:[.5,.5,1.25],tint:'#5a0f2470',fx:['armies','clash','embers'],
   cast:[{who:'vulcan',x:.3,s:1.93},{who:'marina',x:.7,s:1.93,face:-1}],
   text:'Each said the valley could have only one keeper. So they went to war. They fought so long that no one remembered why.'},
  {id:'pro-3',span:5,bg:'spire',at:[.36,.3,1.5],tint:'#39405a66',floor:'none',fx:['steam3'],
   text:'Where fire met water, steam rose. Each year it grew thicker, until it hid the moon. They called it the Long Steam.'},
  {id:'pro-4',span:5,bg:'garden',at:[.3,.6,1.5],tint:'#4a556699',fx:['steam1','rain'],props:[['deadlantern',.72]],
   text:'Under it the gardens drowned and the forges went cold. Both sides were winning a valley no one could live in.'},
  {id:'pro-5',span:7,bg:'sea',at:[.5,.45,1.3],tint:'#9fd8ff55',floor:'ice',fx:['armies','frozen','snow'],
   cast:[{who:'glacier',x:.5,s:2.1,pose:{ward:49}}],
   say:[{who:'glacier',text:'Enough.',x:58,y:14,tail:-1}],
   text:'On the last night Glacier, princess of the Tide Choir, walked between the armies. She froze the battle where it stood. At last the valley was quiet.'},
  {id:'pro-6',span:12,bg:'valley',at:[.62,.22,1.25],tint:'#ffd98a1c',fx:['rays'],props:[['shrine',.5]],
   cast:[{who:'vulcan',x:.2,s:1.85},{who:'sol',x:.38,s:1.93},{who:'glacier',x:.62,s:1.93,face:-1},{who:'marina',x:.8,s:1.85,face:-1}],
   text:'In that quiet both sides saw the truth. Fire alone leaves ash. Water alone leaves ice.',
   text2:'So they swore a pact, the Turning. At each turn of the tide, one fire courier and one water courier carry the valley’s light together. Each carries the other’s power.'}
 ]},
 {id:'rens',title:'The Rens',kicker:'The Shadow',panels:[
  {id:'ren-1',span:7,bg:'sea',at:[.44,.62,1.9],tint:'#14082a80',floor:'none',fx:['steam1'],
   text:'The war ended. The pain did not. It sank into Mount Hollowhorn, the tallest mountain above the valley. There, in the dark, it woke.'},
  {id:'ren-2',span:5,bg:'garden',at:[.3,.6,1.5],tint:'#14082a99',fx:['rain','rens'],props:[['deadlantern',.84]],
   text:'It woke as the Rens: black ghosts with pale, hollow eyes. A Ren feeds on pain. Where people suffer, Rens gather and grow. Small flying Beggles follow and eat what they leave.'},
  {id:'ren-3',span:5,bg:'sea',at:[.5,.2,1.15],tint:'#3a0a2466',floor:'ice',fx:['snow','rens'],
   cast:[{who:'glacier',x:.5,s:2}],
   say:[{who:'glacier',text:'You will not have the valley.',x:59,y:12,tail:-1}],
   text:'Their ruler is Morrath, the Hollow King. Rens are born slowly, from old pain. He wants Glacier’s blood. The blood that froze a war can make his kind breed fast.',
   text2:'“One new Ren for every tear. Then the valley is ours.”'},
  {id:'ren-4',span:7,bg:'spire',at:[.2,.35,1.5],tint:'#bfe9ff26',floor:'ice',fx:['snow'],
   cast:[{who:'vulcan',x:.12,s:1.5},{who:'sol',x:.3,s:1.5},{who:'cinder',x:.5,s:1.5},{who:'marina',x:.7,s:1.5,face:-1},{who:'ripple',x:.88,s:1.4,face:-1}],
   say:[{who:'vulcan',text:'We climb. We bring her home.',x:23,y:1,tail:-1},{who:'ripple',text:'I’m scared. I’m still going.',x:79,y:22,tail:1}],
   text:'They came in the night and carried the princess up Mount Hollowhorn. At dawn her frozen stair was empty.',
   text2:'Five champions swore to climb the mountain and bring her home.'}
 ]},
 {id:'seventh',title:'The Seventh',kicker:'The Hollow King',panels:[
  {id:'sev-1',span:7,bg:'valley',at:[.62,.22,1.25],tint:'#ffd98a14',fx:['rays','seventh'],
   text:'Once there were seven champions, not six. The seventh was Morrath. He was the strongest of them, and he knew it.'},
  {id:'sev-2',span:5,bg:'spire',at:[.36,.3,1.5],tint:'#14082a66',floor:'none',fx:['steam1'],
   cast:[{who:'vulcan',x:.3,s:1.7},{who:'glacier',x:.7,s:1.7,face:-1}],
   say:[{who:'vulcan',text:'We carry the light. We do not own it.',x:42,y:6,tail:-1}],
   text:'He did not want to carry the valley’s light. He wanted to hold it. “Why serve,” he asked, “when we could rule?” The six said no.'},
  {id:'sev-3',span:5,bg:'sea',at:[.44,.62,1.9],tint:'#14082a99',floor:'none',fx:['steam1','rens'],
   text:'So he left them. He climbed Hollowhorn alone, to where the war’s pain had sunk, and learned the magic that feeds on it. To hold more, he split himself. Each piece he tore away became a Ren.'},
  {id:'sev-4',span:7,bg:'sea',at:[.5,.3,1.3],tint:'#3a0a2488',floor:'none',fx:['embers','morrath'],
   text:'The magic gave him a crown. It took his face, his name and his heart.',
   text2:'What came down from the dark was no champion. It was the Hollow King.'}
 ]},
 {id:'cinder',title:'The First to Cross',kicker:'Chapter I',who:[0,0],panels:[
  {id:'cin-1',span:7,bg:'forge',at:[.55,.6,1.25],props:[['lantern',.16]],
   cast:[{who:'cinder',x:.6,s:2.1,pose:dash}],
   say:[{who:'cinder',text:'Too slow!',x:69,y:20,tail:-1}],
   text:'Cinder was born the year the steam cleared. She was left as a baby at the last lantern post. She grew up carrying the messages no one else was fast enough for.'},
  {id:'cin-2',span:5,bg:'forge',at:[.2,.55,1.5],fx:['embers'],
   cast:[{who:'vulcan',x:.28,s:2.1},{who:'cinder',x:.79,s:1.93,face:-1,up:22,pose:leap}],
   say:[{who:'vulcan',text:'Again. Slower.',x:40,y:5,tail:-1}],
   text:'Old Vulcan trained her himself. He taught her to hold a flame steady. He never taught her to stand still.'},
  {id:'cin-3',span:5,bg:'garden',at:[.72,.62,1.6],props:[['barrel',.76]],
   cast:[{who:'ripple',x:.75,s:1.76,face:-1,up:26},{who:'cinder',x:.24,s:2.02}],
   say:[{who:'ripple',text:'…are you going to boil me?',x:63,y:6,tail:1}],
   text:'One evening she chased a firefly across the old battle line. No one from her court had crossed it without a weapon. On the far side, something small hid in a rain barrel.'},
  {id:'cin-4',span:7,bg:'valley',at:[.66,.2,1.3],tint:'#ffd98a14',
   cast:[{who:'ripple',x:.4,s:2.02,pose:run},{who:'cinder',x:.62,s:2.1,pose:run}],
   say:[{who:'cinder',text:'Race you to the moon!',x:70,y:16,tail:-1}],
   text:'She came home with wet paws and a best friend. Now she runs first in every Turning. She has still never been on time.'}
 ]},
 {id:'ripple',title:'The Last Raindrop',kicker:'Chapter II',who:[1,0],panels:[
  {id:'rip-1',span:5,bg:'garden',at:[.5,.55,1.4],tint:'#6fb6d833',fx:['rain2'],props:[['puddle',.5]],
   cast:[{who:'ripple',x:.5,s:2.02}],
   text:'When the Long Steam broke at last, it rained for nine days. In the last drop of the last rain, something opened its eyes.'},
  {id:'rip-2',span:7,bg:'garden',at:[.75,.6,1.4],fx:['rain'],
   cast:[{who:'marina',x:.34,s:2.1},{who:'ripple',x:.66,s:1.68,face:-1}],
   say:[{who:'marina',text:'Fine. But you bail the boat.',x:43,y:6,tail:-1}],
   text:'Captain Marina found him shaking in a tide pool. She did not want a passenger. She could not leave him there.'},
  {id:'rip-3',span:7,bg:'forge',at:[.45,.55,1.3],fx:['embers'],props:[['pillar',.3]],
   cast:[{who:'ripple',x:.22,s:1.93},{who:'vulcan',x:.74,s:2.18,fade:.8}],
   say:[{who:'ripple',text:'Eep.',x:14,y:24,tail:1}],
   text:'Loud forges scare Ripple. So do tall strangers and his own echo. But he is the only spirit in the valley who never saw fire as an enemy.'},
  {id:'rip-4',span:5,bg:'valley',at:[.7,.22,1.4],
   cast:[{who:'ripple',x:.3,s:1.93,pose:run},{who:'cinder',x:.74,s:2.02,pose:dash}],
   say:[{who:'ripple',text:'W-wait for me!',x:39,y:5,tail:-1}],
   text:'The elders said a sprite that shy could never carry the spring. Then a fox in a red scarf asked him to race. He has not stopped running since.'}
 ]},
 {id:'vulcan',title:'The Weight of the Hammer',kicker:'Chapter III',who:[0,1],panels:[
  {id:'vul-1',span:7,bg:'forge',at:[.6,.5,1.2],tint:'#7a141e66',fx:['armyfire','embers','steam1'],
   cast:[{who:'vulcan',x:.56,s:2.27}],
   text:'In the war, Vulcan led the Ember Court’s army. No one beat him. Where his hammer fell, rivers turned to steam.'},
  {id:'vul-2',span:5,bg:'sea',at:[.5,.6,1.5],tint:'#b9c4d655',fx:['ships','steam2'],
   cast:[{who:'vulcan',x:.2,s:1.51}],
   text:'At the Battle of the Reef he boiled the sea under a whole fleet. It was his greatest win. It is the one thing he would take back.'},
  {id:'vul-3',span:5,bg:'sea',at:[.5,.45,1.3],tint:'#9fd8ff55',floor:'ice',fx:['frozen','snow'],
   cast:[{who:'vulcan',x:.22,s:2.02},{who:'glacier',x:.82,s:2.02,face:-1}],
   say:[{who:'vulcan',text:'Then let it end with me.',x:33,y:2,tail:-1}],
   text:'When Glacier’s frost stopped his last charge, he was the first to lay down his weapon. He has guarded the pact ever since.'},
  {id:'vul-4',span:7,bg:'garden',at:[.5,.6,1.3],
   cast:[{who:'vulcan',x:.36,s:2.1,pose:run},{who:'marina',x:.62,s:2.1,pose:run}],
   say:[{who:'marina',text:'You’re late, tin-head.',x:70,y:16,tail:-1}],
   text:'Now he trains the young couriers and fixes the pact gates. He walks the Turning beside the captain whose ship he sank. They never speak of it. They both always come.'}
 ]},
 {id:'marina',title:'Letters Under the Tide',kicker:'Chapter IV',who:[1,1],panels:[
  {id:'mar-1',span:5,bg:'sea',at:[.5,.6,1.5],tint:'#b9c4d640',fx:['kingfisher','steam1'],
   cast:[{who:'marina',x:.26,s:2.02}],
   text:'Captain Marina lost her ship, the Kingfisher, at the Battle of the Reef. She stopped taking orders that day. She became a smuggler and sold what the war made rare.'},
  {id:'mar-2',span:7,bg:'spire',at:[.5,.45,1.2],fx:['mail'],
   cast:[{who:'sol',x:.1,s:1.43,fade:.85},{who:'marina',x:.5,s:2.18},{who:'glacier',x:.9,s:1.43,face:-1,fade:.85}],
   say:[{who:'marina',text:'Enemy mail costs double.',x:58,y:8,tail:-1}],
   text:'Her strangest cargo was paper. A mage of the fire side and a princess of the high ice were writing to each other. Only one captain was bold enough to carry the letters.'},
  {id:'mar-3',span:5,bg:'garden',at:[.2,.6,1.5],tint:'#0a143866',props:[['lantern',.74],['letters',.28]],
   cast:[{who:'marina',x:.5,s:2.1}],
   text:'She read every one. Somewhere between the star maps and the dried flowers, she stopped doing it for money.'},
  {id:'mar-4',span:7,bg:'valley',at:[.62,.22,1.4],
   cast:[{who:'vulcan',x:.27,s:2.02},{who:'marina',x:.73,s:2.02,face:-1}],
   say:[{who:'vulcan',text:'…Thank you, Captain.',x:35,y:4,tail:-1},{who:'marina',text:'Don’t make it weird.',x:65,y:34,tail:1}],
   text:'Now she walks the Turning with the knight who sank her ship. She has not forgiven him. But she has started to save him a seat.'}
 ]},
 {id:'sol',title:'The One Who Counted the Moon',kicker:'Chapter V',who:[0,2],panels:[
  {id:'sol-1',span:7,bg:'spire',at:[.42,.32,1.2],tint:'#39405a4d',fx:['steam1'],props:[['telescope',.66]],
   cast:[{who:'sol',x:.42,s:2.1}],
   text:'Sol watched the stars for the Ember Court. In a war, no one listens to a star watcher. So only he was looking up when the moon began to fade.'},
  {id:'sol-2',span:5,bg:'spire',at:[.7,.4,1.5],props:[['chart',.72]],
   cast:[{who:'sol',x:.3,s:2.1}],
   say:[{who:'sol',text:'I do hate being right.',x:41,y:2,tail:-1}],
   text:'He measured it for a year. The numbers were cruel. A few more winters of war steam, and the valley would never see the sky again.'},
  {id:'sol-3',span:5,bg:'spire',at:[.3,.35,1.3],fx:['mailout'],
   cast:[{who:'sol',x:.26,s:2.02}],
   text:'His own side would not listen. So he sealed his proof with a gold star and sent it across the lines, to the one mind sharp enough to check his sums.'},
  {id:'sol-4',span:7,bg:'forge',at:[.75,.5,1.3],tint:'#2a0f3a55',props:[['lantern',.82],['note',.66]],
   cast:[{who:'sol',x:.42,s:2.18}],
   say:[{who:'glacier',text:'“You are right.”',x:71,y:10,tail:0}],
   text:'Her answer was three words long. It was the start of the end of the war. He kept it. He tells everyone he lost it.'}
 ]},
 {id:'glacier',title:'The Frozen Night',kicker:'Chapter VI',who:[1,2],panels:[
  {id:'gla-1',span:5,bg:'spire',at:[.2,.35,1.5],tint:'#bfe9ff26',floor:'ice',fx:['snow'],
   cast:[{who:'glacier',x:.5,s:2.18}],
   text:'Glacier grew up in the high ice, princess of the Tide Choir and its oracle. She could see every way the war might end. For years, not one was worth telling.'},
  {id:'gla-2',span:7,bg:'spire',at:[.6,.4,1.2],floor:'ice',fx:['snow','mailin'],
   cast:[{who:'glacier',x:.64,s:2.1,face:-1}],
   say:[{who:'glacier',text:'Oh. There you are.',x:73,y:12,tail:-1}],
   text:'Then a letter came from the enemy, sealed with a gold star and full of terrible sums. It was the first future she had not already seen.'},
  {id:'gla-3',span:7,bg:'sea',at:[.5,.45,1.3],tint:'#9fd8ff66',floor:'ice',fx:['armies','frozen','snow'],
   cast:[{who:'glacier',x:.5,s:2.27,pose:{ward:49}}],
   text:'Words could not stop two armies. So on the last night she walked between them and froze everything. Every wave and every flame stood still.'},
  {id:'gla-4',span:5,bg:'valley',at:[.66,.2,1.4],tint:'#ffd98a14',
   cast:[{who:'sol',x:.24,s:2.02},{who:'glacier',x:.78,s:2.02,face:-1}],
   say:[{who:'sol',text:'Did you see this coming?',x:40,y:1,tail:-1},{who:'glacier',text:'I hoped.',x:61,y:36,tail:1}],
   text:'It took almost all the cold she had. She still tires fast. She still smiles like someone who knows the ending. Then the Rens came.'}
 ]},
 {id:'pyra',title:'Nine Falls',kicker:'Chapter VII',who:[0,3],panels:[
  {id:'pyr-1',span:7,bg:'forge',at:[.35,.5,1.3],fx:['embers'],
   cast:[{who:'pyra',x:.5,s:2.27}],
   text:'After the war the forges were quiet at night. Pyra climbed on a roof and danced until someone lit a lamp. Soon the whole street was lit.'},
  {id:'pyr-2',span:5,bg:'garden',at:[.4,.6,1.4],fx:['rain'],
   cast:[{who:'pyra',x:.28,s:2.02,pose:{lean:-.3}},{who:'koi',x:.74,s:2.02,face:-1}],
   say:[{who:'koi',text:'Again?',x:66,y:10,tail:1}],
   text:'She asked an old man by a pool to move, so she could practise there. He said no. They fought for the spot. She lost nine times.'},
  {id:'pyr-3',span:12,bg:'valley',at:[.62,.22,1.3],
   cast:[{who:'koi',x:.3,s:2.02},{who:'pyra',x:.64,s:2.1,pose:leap}],
   say:[{who:'pyra',text:'Ten!',x:72,y:8,tail:-1}],
   text:'The tenth time she stopped pushing and moved with him, like water. He laughed and gave her half the bridge.'}
 ]},
 {id:'koi',title:'The Man Who Did Not Move',kicker:'Chapter VIII',who:[1,3],panels:[
  {id:'koi-1',span:5,bg:'garden',at:[.3,.6,1.5],
   cast:[{who:'koi',x:.5,s:2.18}],
   text:'Koi sat down by the last bridge with a rod and no hook on the line. He liked the quiet. That was forty years ago.'},
  {id:'koi-2',span:7,bg:'sea',at:[.5,.5,1.25],tint:'#5a0f2470',fx:['armies','clash'],
   cast:[{who:'koi',x:.5,s:2.1}],
   text:'The war came past him twice. Both armies shouted at him to move. In the end both of them walked around.'},
  {id:'koi-3',span:12,bg:'garden',at:[.6,.55,1.3],
   cast:[{who:'ripple',x:.32,s:1.85},{who:'koi',x:.62,s:2.1,face:-1}],
   say:[{who:'ripple',text:'P-please come with us?',x:40,y:12,tail:-1}],
   text:'Then a small sprite asked him, very quietly, to carry the spring. No one had ever said please before. He put the rod away and stood up.'}
 ]},
 {id:'finale',title:'The Climb Begins',kicker:'Epilogue',panels:[
  {id:'fin-1',span:12,bg:'valley',at:[.62,.24,1.15],tint:'#ffd98a1c',fx:['rays'],
   cast:[{who:'vulcan',x:.1,s:1.5},{who:'sol',x:.26,s:1.5},{who:'cinder',x:.42,s:1.5},{who:'ripple',x:.58,s:1.5,face:-1},{who:'glacier',x:.74,s:1.5,face:-1,fade:.28},{who:'marina',x:.9,s:1.5,face:-1}],
   text:'Six champions kept the valley’s light. Now one is gone.',
   text2:'Five will climb to bring her home. The road up the mountain starts in Story mode.'}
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

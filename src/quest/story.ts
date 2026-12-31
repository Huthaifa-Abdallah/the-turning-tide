// Story mode data: who can be played, what they fight with, what the trader sells, the eight stages of the
// climb and every spoken line. Text lives here so it can be edited or translated in one place.

// Glacier is the hostage, so five champions can be chosen. The index here is the hero number used everywhere.
export const cast=['cinder','vulcan','sol','ripple','marina']
export const heroName=['Cinder','Vulcan','Sol','Ripple','Marina']
export const heroWho:[number,number][]=[[0,0],[0,1],[0,2],[1,0],[1,1]]
export const heroTint=['#ff9852','#ff6a4a','#ffd166','#55eeff','#7fb2ff']
// Every champion fights up close. They differ in speed, reach and weight, not in range.
// kind: 0 twin knives, 1 hammer, 2 staff, 3 wand, 4 cutlass. reach is how far a blow lands in front; slow is how long a touched foe stays slowed.
export type Kit={weapon:string,kind:number,dmg:number,cd:number,reach:number,slow?:number,hint:string}
export const kits:Kit[]=[
 {weapon:'Ember knives',kind:0,dmg:1,cd:9,reach:62,hint:'Two quick knives. Short reach, many cuts.'},
 {weapon:'Forge hammer',kind:1,dmg:3,cd:27,reach:88,hint:'Slow, heavy blows that throw foes back.'},
 {weapon:'Sun staff',kind:2,dmg:2,cd:20,reach:108,hint:'A long staff. Its flare reaches past a blade.'},
 {weapon:'Tide wand',kind:3,dmg:1,cd:13,reach:80,slow:110,hint:'Quick taps that slow whatever they touch.'},
 {weapon:'Reef cutlass',kind:4,dmg:2,cd:17,reach:82,hint:'A corsair’s sword. Steady and sharp.'}]

// Every champion is born with one ability of their own. It costs nothing and comes back on a timer. cd is that timer, in steps of the game clock (60 a second).
export type Skill={name:string,text:string,cd:number,col:string}
export const skills:Skill[]=[
 {name:'Cinder dash',text:'A burning dash, on the ground or in the air. Nothing can touch her and everything in the way is cut.',cd:480,col:'#ff9852'},
 {name:'Forge quake',text:'The hammer comes down. Foes near him are thrown, dazed and left open, shields and shells too.',cd:840,col:'#ff6a4a'},
 {name:'Sun shield',text:'A dome of light around him for five seconds. Nothing hurts Sol or any friend inside it.',cd:1200,col:'#ffd166'},
 {name:'Still water',text:'Every foe near him freezes where it is for three seconds, and their shots fall out of the air.',cd:960,col:'#55eeff'},
 {name:'Riptide',text:'A pull of the sea. Foes near her are dragged to her blade and left dazed.',cd:780,col:'#7fb2ff'}]
export const spellName=['','Flame ring','Mending light','Stone ward','Blade storm']
export type Good={id:string,name:string,text:string,cost:number[],spell?:number}
export const goods:Good[]=[
 {id:'tonic',name:'Heart tonic',text:'Gives back one heart.',cost:[10]},
 {id:'edge',name:'Sharper edge',text:'Your weapon hits harder. Three levels.',cost:[20,40,70]},
 {id:'quick',name:'Quick hands',text:'You attack faster.',cost:[45]},
 {id:'flame',name:'Flame ring',text:'Spell. A ring of fire burns every foe near you.',cost:[40],spell:1},
 {id:'mend',name:'Mending light',text:'Spell. One heart for you and friends close by.',cost:[50],spell:2},
 {id:'ward',name:'Stone ward',text:'Spell. A shield that stops the next two hits.',cost:[40],spell:3},
 {id:'storm',name:'Blade storm',text:'Spell. Blades spin around you and cut every foe close by.',cost:[55],spell:4}]

export const foeName=['Ren','Ren wisp','Ren brute','Ren howler','Beggle','Gnasher','The traitor','Ren captain','Morrath, the Hollow King','Ren warden','Thornbloom','Cinder imp','Hollow worm']

// One line per foe, in the order of foeName: how to read it and how to beat it. Shown the first times it comes near, and again when a blow bounces off.
export const foeTips=[
 'Ren: it leans back and glows red, then lunges. Step aside, then strike while it recovers',
 'Wisp: it stops dead before it darts. A heavy third blow breaks the dart',
 'Brute: it cannot steer its charge. Jump the ground wave, then strike while it is dazed',
 'Howler: weak up close. A heavy third blow breaks its spell',
 'Beggle: it shivers, then dives for your coins. Hit it on the way down',
 'Gnasher: nothing cracks it while it rolls. Jump it, then strike while it is dizzy',
 'The traitor fires in threes, then rushes. Roll through the rush and strike',
 'Captain: roll through the charge, jump the wave, strike while it is dazed',
 'Morrath: watch the ground when he glows. When the bell rings, hit with everything',
 'Warden: the shield stops every blow from the front. Roll behind it, or strike after its rush',
 'Thornbloom: shut petals turn every blow. Strike while it is open',
 'Cinder imp: it lifts a coal before it throws. Close in while its hands are empty',
 'Worm: it rears up before it snaps. Step back, then strike while it lies flat']
// Why a heart was lost: what did it, and what to do next time. 0 to 11 are foes by kind, the rest are the numbers in WHY in sim.ts.
export const causes:Record<number,[string,string]>={
 0:['Ren lunge','It glows red first. Step or roll aside.'],1:['Wisp dart','It stops dead before it darts. Move then.'],
 2:['Brute charge','Roll through it, or jump clear.'],4:['Beggle dive','It shivers before it dives. Roll.'],
 5:['Gnasher roll','Jump over it.'],6:['The traitor’s rush','Roll through it when the red mark fills.'],
 7:['Captain’s charge','Roll through it, or jump clear.'],8:['Morrath’s touch','Keep out from under him.'],
 9:['Warden shield rush','It plants its feet first. Roll through to its back.'],12:['Worm bite','It rears up first. Step back or jump.'],
 30:['Shadow bolt','Roll through it or step off its line.'],31:['Falling burr','Leave the red mark on the ground.'],
 32:['Thorn','They fly in threes. Roll through, or stand well back.'],33:['Ground wave','Jump over it.'],34:['Hot coal','Move from where it will land.'],
 40:['A long fall','You are back on safe ground, away from the edge.'],41:['Spikes','Jump over them.'],42:['Fire vent','Sparks come first. Wait, then cross.'],
 43:['Swinging blade','Go just after it passes.'],44:['Cave bat','They keep the same path. Time your step.'],
 45:['Burning ground','Wait for it to burn out, or jump it.'],46:['Falling stone','It shakes before it drops. Keep moving.']}

// meadow marks a stage in open country: its sky, soil and plants are drawn in code.
export type Stage={meadow?:boolean,name:string,theme:string,bg:string,tint:string,rock:[string,string,string],song:'cistern'|'forge'|'race',about:string,trial:string}
export const stages:Stage[]=[
 {meadow:true,name:'The Quiet Road',theme:'Valley edge',bg:'',tint:'#00000000',rock:['#3a3040','#7fd65a','#1c1626'],song:'cistern',about:'The road out of the valley, under the moon. Grass, old stones and the first sign that something is wrong.',trial:'Learn the road'},
 {name:'Lantern Woods',theme:'Old forest',bg:'belfry',tint:'#04122a99',rock:['#182e3a','#8fd08a','#0b1a26'],song:'cistern',about:'A locked door, and its key at the top of a hard climb.',trial:'Climb for the key'},
 {name:'The Weeping Mill',theme:'Drowned mill',bg:'temple',tint:'#0a2a3a8c',rock:['#1e3548','#7fc6d8','#0c1c2c'],song:'cistern',about:'A plate for every climber. Someone is crying inside the mill.',trial:'Stand together'},
 {name:'Brass Foothills',theme:'Forge ruins',bg:'forge',tint:'#1a070870',rock:['#33201f','#e0984a','#1a0e12'],song:'forge',about:'Dart boards on the doors. Rock with teeth on the road.',trial:'Strike every board'},
 {name:'The Broken Bridge',theme:'River gorge',bg:'sea',tint:'#0a0c3085',rock:['#252a52','#9aa8ff','#12143a'],song:'race',about:'Gaps too wide to jump. Throw a rope. Watch your coins.',trial:'Cross the gorge'},
 {name:'The Deep Cave',theme:'Under the mountain',bg:'forge',tint:'#05040cd0',rock:['#221a26','#b98a5a','#0e0a12'],song:'forge',about:'The only way through is under. Bats, falling stone and fire in the dark.',trial:'Trust no one'},
 {name:'The Long Run',theme:'Storm ledge',bg:'spire',tint:'#12083a80',rock:['#2a2458','#c4a8ff','#141033'],song:'race',about:'The Hollow Tide is behind you from the first step. If it touches anyone, you start again.',trial:'Run'},
 {name:'The Crown of Hollowhorn',theme:'The peak',bg:'sea',tint:'#16041cb0',rock:['#221428','#ff7ab0','#120a16'],song:'forge',about:'The sky is turning grey. Morrath waits at the top with the princess, and the sun is coming for him. End it.',trial:'Face the Hollow King'}]

// The whole climb is made in one night, because the Rens and their king burn in sunlight: he must be done with her before dawn.
// This is the hour of each stage, shown beside its name.
export const hours=['midnight','one o’clock','two o’clock','three o’clock','four o’clock','five o’clock','first grey','dawn']
// The eight stations on the road map: a short name and a small sign, drawn on a 24 by 24 grid. Each takes the colour of its stage's ground.
export const stations:[string,string][]=[
 ['Road','M12 3V21M12 6H19L21 8.5L19 11H12M12 12H6L4 14.5L6 17H12'],
 ['Woods','M12 3L5 13H9L6 18H18L15 13H19ZM12 18V22'],
 ['Mill','M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M12 4V20M4 12H20M6.3 6.3L17.7 17.7M17.7 6.3L6.3 17.7'],
 ['Forge','M4 8H17Q20 8 21 6V10Q19 12 15 12V15H18V18H6V15H9V12Q5 12 4 8Z'],
 ['Bridge','M2 15H22M4 15V9M20 15V9M4 9Q12 16 20 9M8 15V12M12 15V13M16 15V12'],
 ['Cave','M3 20V12Q3 4 12 4Q21 4 21 12V20M8 20V14Q8 10 12 10Q16 10 16 14V20'],
 ['Run','M2 16Q6 8 10 14Q13 18 16 10Q18 6 22 9M2 20H22'],
 ['Crown','M3 18L5 7L9.5 12L12 5L14.5 12L19 7L21 18ZM3 21H21']]

// A line is [speaker, text]. Speakers: a and b are the first and second champions still standing, lead is whoever reached the place first,
// guide is the champion who was not chosen and walks with the party, the rest are named folk.
export type Line=[string,string]
export const speaker:Record<string,[string,string]>={
 pim:['Pim the Peddler','#ffd98a'],ripple:['Ripple','#55eeff'],tobin:['Old Tobin','#ffe9b8'],ren:['A Ren','#b9a0ff'],king:['Morrath','#ff7ab0'],
 glacier:['Princess Glacier','#bff3ff'],captain:['Ren captain','#b9a0ff']}

export type Talk={intro:Line[],at:Line[][],free?:Line[],clear?:Line[],boss?:Line[],won?:Line[]}
export const talk:Talk[]=[
 {intro:[['a','He has an hour on us. We bring her back before the sun comes up.'],['b','The road goes up. So do we.']],
  at:[[['lead','Whoa… worms.'],['lead','That is never a good sign.']],
      [['ren','Pain… you carry so much pain…'],['a','Then come and take it.']],
      [['pim','Coins for me, sharp things for you. Fair?'],['a','Who are you?'],['pim','Pim. I sell. You will see me again.']]],
  clear:[['a','First stretch done. The moon is still high. Keep moving.']]},
 {intro:[['guide','Wait! You are not going without me.'],['a','You are late.'],['guide','I know the old roads. Follow me.']],
  at:[[['b','A locked door. And the key is up there.'],['a','Of course it is. We climb.']],
      [['pim','You walk slow. I had time to make tea.']]],
  clear:[['b','I heard crying ahead. Not a Ren. A man.']]},
 {intro:[['a','That crying. It comes from the mill.']],
  at:[[['guide','Plates on pillars. Stand on every one at once and the door opens.'],['a','Then nobody climbs alone.']],
      [['pim','An old man in a cage up there. Bad for trade. Free him.']]],
  free:[['tobin','Thank you. I am Tobin. I rang the valley bell for fifty years.'],['a','Why did they cage you?'],['tobin','Rens hate that bell. One day you will need it.'],['tobin','Go. I walk slow, but I walk far.']],
  clear:[['a','We saved one. I will remember his face.']]},
 {intro:[['guide','Gnashers. Rock with teeth. Jump when they roll.'],['a','And when they stop?'],['guide','Then you hit them. Hard.']],
  at:[[['b','Dart boards on the door. They will not hold still.'],['a','Then we do not miss.']],
      [['pim','Gnashers ate my cart. I built a new one. Prices went up. No they did not.']]],
  clear:[['guide','See? I am useful.']]},
 {intro:[['a','That is the bridge?'],['b','That was the bridge.'],['guide','There is rope on the posts. Throw it across.']],
  at:[[['b','Beggles! They want our coins!'],['a','Kill it and the coins come back.']],
      [['pim','A Beggle took my hat. Twice. I want it dead.']]],
  clear:[['guide','The cave cuts through the mountain. I know a way.']]},
 {intro:[['guide','Stay close to me in the dark.'],['a','You walk very sure for someone new here.']],
  at:[[['guide','This way. A short path. Trust me.']],
      [['pim','If someone says trust me in the dark, hold your coins.']]],
  boss:[['guide','Stop. This is as far as you go.'],['a','What are you doing?'],['guide','Morrath pays in power. You pay in nothing.'],['a','You were our friend.'],['guide','I was. Draw.']],
  free:[['captain','The king said you would come. He said you would cry.'],['a','He was wrong.']],
  clear:[['a','We do not speak that name again.'],['b','Listen. Something is coming up behind us. Something big.']]},
 {intro:[['king','Run, little lights. My Tide is hungry.'],['a','Do not stop. Do not look back.']],
  at:[[['b','The door! Get through the door!'],['a','It cannot follow us here.']],
      [['pim','I heard the noise. I held the door. You are welcome.']]],
  clear:[['a','Everyone still here? Good. One more climb.']]},
 {intro:[['glacier','You came. You fools. You came.'],['glacier','He was one of us once. The seventh champion.'],['king','I wanted to rule, not to serve. Magic gave me a crown. It took my face.'],['king','Her blood will make a Ren for every tear in this valley.'],['a','You are out of night, Morrath. Look at the sky.']],
  at:[[['pim','Last shop before the top. Buy like you mean to live.']]],
  boss:[['king','Hit me. Hurt me. I only grow.']],
  won:[['a','The sun! Look!'],['king','No. Not the light… Seven… there were seven…'],['glacier','It is over. Rest now, Morrath.'],['tobin','A bell for the dead, and a road for the living.'],['a','Let us go home.']]}]

// What a champion says with their last heart gone, and what a friend answers.
export const lastWords=['Run fast… for me.','Hold the line. That is an order.','I was not… wrong about you.','I am not scared. Not now.','Good tide, crew. Finish it.']
export const farewell=['Sleep. I will carry your light.','Rest, friend. We finish this.','You will see the moon again. I swear it.','I have you. Go easy.','Your road ends. Ours does not.']
export const bellLines:Line[]=[['king','Your pain feeds me. Nothing can touch me now.'],['tobin','One thing can, shadow.'],['tobin','A bell rung for the dead!'],['a','His shield is down. Now!']]
export const pimHello=['Coins for me, sharp things for you.','Still alive? Good. Dead people buy nothing.','You climb, I sell. That is the deal.','Look. Touch. Pay.']
// Shown on the road the first time each thing is met.
export const hints=['Use to attack · Dash to roll through danger','Hit every stone before its light fades','Break the cage to free them','Pull the lever to open the way']

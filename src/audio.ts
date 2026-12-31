import {Howl,Howler} from 'howler'
import {ZZFX} from 'zzfx'
import {Score} from './score.ts'
import {pieces,type Piece} from './compose.ts'

// Three buses under one master: music (Howler, cross-faded), effects (ZzFX, built from code) and interface (Kenney clips).
// Sliders are 0..100. Gains stay linear so the balance matches the mix the game shipped with.
export type Mix={master:number,music:number,effects:number,muted:boolean}
export type Song='cistern'|'forge'|'race'|'sprint'|Piece
export const songNames:Record<Song,string>={forge:'The Brass Engine',cistern:'Lantern Waltz',race:'Rooftop Rally',sprint:'Starting Line',
 bastion:'Sand and Timber',abyss:'Leaves over the Drop',glacier:'Thin Ice',executioner:'The Engine Wakes'}
const mix:Mix={master:70,music:35,effects:75,muted:false}
const FADE=700,trim:Record<Song,number>={cistern:1,forge:.66,race:1,sprint:.8,bastion:.85,abyss:.95,glacier:.9,executioner:.75}
const songs:Partial<Record<Song,Howl|Score>>={}
let current:Song|''='',bus:GainNode|null=null,fadeUntil=0

// ZzFX opens a context of its own when it loads. Its samples play through Howler's context here, so release it.
void ZZFX.audioContext.close().catch(()=>{})
const level=()=>mix.muted?0:mix.master/100
// The Arena raises the music as a round gets tense and dips it under a heavy blow.
let lift=1,dip=1,dipTimer=0,rate=1,heat=0
const musicLevel=(s:Song)=>Math.min(1,level()*mix.music/100*trim[s]*(songs[s] instanceof Score?1:lift)*dip)
const effectsLevel=()=>level()*mix.effects/100
function effectsBus(){
 Howler.volume(1)
 const ctx=Howler.ctx
 if(!ctx||!Howler.usingWebAudio)return null
 if(!bus){bus=ctx.createGain();bus.connect(Howler.masterGain)}
 bus.gain.value=.2*effectsLevel()
 return ctx.state==='running'?bus:null
}

export function setMix(next:Partial<Mix>){
 Object.assign(mix,next)
 if(current)songs[current]!.volume(musicLevel(current))
 for(const k in clips)clips[k as Clip].volume(.24*effectsLevel())
 effectsBus()
}
export const playing=()=>current
const settle=()=>{if(current&&Date.now()>=fadeUntil)songs[current]!.volume(musicLevel(current))}
// -1 is before and after a round, 0 an ordinary moment, 1 the last two fighters, 2 overtime.
// A layered piece answers by adding layers. The recorded tracks can only speed up a little.
export function tension(n:number){
 if(n===heat)return
 heat=n;rate=[1,1,1.04,1.09][n+1];lift=[1,1,1.18,1.32][n+1]
 const s=current&&songs[current]
 if(s instanceof Score)s.heat(n)
 else if(s)s.rate(rate)
 settle()
}
export function duck(ms=180){
 dip=.45;settle();clearTimeout(dipTimer)
 dipTimer=window.setTimeout(()=>{dip=1;settle()},ms)
}
// Start a track, or cross-fade to it from the one that is playing.
export function song(next:Song){
 const own=pieces.includes(next as Piece)
 if(own&&!Howler.usingWebAudio)next='race'
 if(next===current){if(Date.now()>=fadeUntil)songs[next]!.volume(musicLevel(next));return}
 const old=current&&songs[current]
 if(old)glide(old,0,()=>old.stop())
 const s=songs[next]??=own&&next!=='race'?new Score(next as Piece):new Howl({src:['/'+next+(next==='sprint'?'.wav':'.mp3')],loop:true,volume:0})
 current=next
 s.off('fade');s.stop();s.volume(0);s.rate(s instanceof Score?1:rate);if(s instanceof Score)s.heat(heat);s.play();glide(s,musicLevel(next))
}
// Howler never finishes a fade between equal volumes, which happens while muted, so those jump instead.
function glide(h:Howl|Score,to:number,done?:()=>void){
 const from=h.volume()
 h.off('fade')
 if(Math.abs(from-to)<.02){h.volume(to);done?.();return}
 fadeUntil=Date.now()+FADE
 if(h instanceof Score){h.fade(from,to,FADE,done);return}
 if(done)h.once('fade',done)
 h.fade(from,to,FADE)
}

// ZzFX parameters: volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide,
// pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo, filter.
const recipes={
 pistol:[.33,0,416,,.013,.09,3,1.6,-32,,,,,.28,,.2,,.5,.018],
 rapid:[.22,0,610,,.01,.046,3,1.3,-44,,,,,.42,,,,.4,.012],
 blast:[.49,0,132,,.05,.21,4,1.5,-4,,,,,1.4,,.16,,.5,.04],
 rail:[.41,0,1180,.005,.035,.26,2,1.5,-23,,320,.052,,.08,.035,,.05,.5,.032],
 pulse:[.24,0,730,,.03,.085,1,1.4,-16,,,,,.12,,,,.4,.016],
 hook:[.4,0,207,.02,.035,.16,4,1.4,-8,,530,.068,,.9,,,,.55,.03],
 thrust:[.32,0,460,.01,.025,.14,4,1.2,-14,,,,,.42,,,,.6,.03],
 shell:[.3,0,330,.01,.04,.24,1,1.1,3,,160,.07,,,,,.06,.48,.03],
 gale:[.25,0,520,.02,.06,.18,0,1.5,9,,,,,.08,,,.05,.4,.04],
 spark:[.3,0,820,.005,.03,.13,2,1.3,-6,,440,.055,,,,,.05,.45,.02],
 snarl:[.36,0,131,.03,.12,.14,3,1.4,1,,,,,.29,,,,.55,.04],
 dive:[.32,0,1130,.05,.06,.22,0,1.3,-7,,,,,.08,,,,.55,.04],
 rumble:[.48,0,87,.05,.24,.21,4,1.6,.1,,,,,.44,,,,.5,.05],
 jump:[.55,0,300,.01,.03,.12,1,1.4,8.5,,,,,,,,,.62,.03],
 hurt:[.9,0,180,.02,.1,.35,2,1.8,-4,-1,,,,1.2,,.3,.05,.7,.1],
 swap:[.7,0,130,.05,.2,.4,0,1.5,6,.5,120,.08,.06,,,,.12,.7,.1],
 dash:[.6,0,520,.01,.03,.12,4,.6,-12,,,,,1.5,,,,.6,.02],
 ward:[.65,0,270,.03,.12,.25,1,1.2,5,,180,.07,,,,,.1,.75,.05],
 seal:[.7,0,1220,.01,.05,.22,1,1.6,,,520,.06,,,,,.03,.7,.03],
 device:[.55,0,700,,.02,.07,2,1.6,-9,,,,,.3,,.1,,.6,.02],
 note:[.6,0,523.25,.01,.06,.2,1,1.5,,,,,,,,,.04,.7,.04],
 // Story mode: bow and spell shots, a hammer swing, a hit, a coin, a foe fading, a spell, a gate, the bell and a fall.
 shot:[.4,0,620,.01,.02,.08,1,1.8,-14,,,,,.4,,,,.6,.02],
 swing:[.55,0,160,.01,.04,.12,4,1.2,-6,,,,,1.4,,.1,,.6,.03],
 // A blow turned by steel, a heavy blow, a blow on a weak moment, and the short rising note of an attack about to come.
 clank:[.5,0,1150,,.02,.16,2,2.2,-1,,-320,.03,,.2,,.1,.03,.6,.03],
 heavy:[.7,0,105,,.05,.17,3,1.5,-2,,,,,1.3,,.25,,.7,.03],
 weak:[.55,0,520,,.04,.17,1,1.3,,,260,.05,,.3,,,,.7,.02],
 alert:[.26,0,820,.01,.03,.07,1,1.4,,,240,.04,,,,,,.7,.02],
 hit:[.45,0,240,,.02,.09,3,1.4,-7,,,,,1.2,,.2,,.6,.02],
 coin:[.45,0,1320,,.03,.1,1,1.6,,,440,.04,,,,,,.6,.02],
 kill:[.55,0,140,.01,.06,.24,3,1.3,-3,,,,,1.6,,.3,.04,.7,.06],
 cast:[.6,0,420,.03,.14,.3,1,1.3,7,,200,.08,,,,,.12,.75,.06],
 gate:[.6,0,90,.03,.2,.35,2,1.6,2,,,,,.6,,.2,.1,.7,.1],
 // Arena: the low body of a big hit, a blade through air, a shot turned back, and the pulse of a tense round.
 thump:[.95,0,64,.002,.05,.2,0,1.6,-1.2,,,,,.5,,.05,,.7,.05],
 whoosh:[.34,0,300,.02,.03,.12,4,.8,-9,,,,,1.7,,,,.5,.04],
 parry:[.6,0,1480,,.03,.3,1,1.9,,,620,.03,,.05,,,.05,.6,.04],
 beat:[.5,0,58,.005,.04,.13,0,1.5,-.6,,,,,.1,,,,.7,.03],
 bell:[.9,0,392,.01,.5,.9,1,1.1,,,,,,,,,.2,.8,.2],
 // The things the new stages are made of: planks giving way, ice cracking and bursting, and the solar cannon.
 wood:[.6,0,190,,.02,.13,4,2.2,-3,,,,.018,1.5,,.35,,.6,.03],
 ice:[.34,0,1720,,.01,.09,2,2.6,-9,,-420,.012,.02,.7,,,,.5,.02],
 shatter:[.62,0,980,.002,.06,.5,2,2.4,-3,,540,.03,.045,1.1,,.05,.07,.5,.09],
 charge:[.4,0,92,.75,.28,.12,2,1.2,5.2,.08,,,.05,.12,,,,.6,.05],
 lock:[.34,0,880,.004,.07,.05,1,1.4,,,,,.075,,,,,.7,.02],
 beam:[.62,0,74,.02,1.1,.3,2,1.7,,,,,,1.1,9,.18,.04,.8,.1],
 steam:[.3,0,1400,.05,.2,.55,4,.3,-1.4,,,,,2.6,,,,.4,.1],
 fall:[.8,0,220,.04,.3,.6,1,1.5,-2,,-80,.15,,,,,.2,.7,.2],
} satisfies Record<string,(number|undefined)[]>
export type Sfx=keyof typeof recipes|'win'
const built:Partial<Record<keyof typeof recipes,AudioBuffer>>={}
function voice(name:keyof typeof recipes,rate=1,after=0,gain=1){
 const out=effectsBus(),ctx=Howler.ctx
 if(!out||!effectsLevel())return
 let buffer=built[name]
 if(!buffer){
  const samples=ZZFX.buildSamples(...recipes[name])
  buffer=built[name]=ctx.createBuffer(1,samples.length,ZZFX.sampleRate)
  buffer.getChannelData(0).set(samples)
 }
 const source=ctx.createBufferSource()
 source.buffer=buffer;source.playbackRate.value=rate;
 if(gain===1)source.connect(out)
 else{const g=ctx.createGain();g.gain.value=gain;source.connect(g);g.connect(out)}
 source.start(ctx.currentTime+after)
}
// A repeated cue shifts pitch a little each time so it does not sound stamped.
export function sfx(name:Sfx,rate=1,gain=1){
 if(name==='win'){[1,1.26,1.5,2].forEach((rate,k)=>voice('note',rate,k*.1));return}
 voice(name,rate*(.96+Math.random()*.08),0,gain)
}

const names=['move','press','confirm','back','open','toggle','page','error'] as const
export type Clip=typeof names[number]
const clips={} as Record<Clip,Howl>
for(const k of names)clips[k]=new Howl({src:['/ui/'+k+'.wav'],volume:.24*effectsLevel()})
export function ui(name:Clip){if(effectsLevel())clips[name].play()}

// Builds public/sprint.wav, the loop the home screen plays while Race is selected.
// Original tune made from code. Run: node tools/race-menu-music.mjs
import {writeFileSync} from 'node:fs'

const RATE=22050,BPM=150,STEP=Math.round(RATE*60/BPM/4),BARS=16
const out=new Float64Array(STEP*16*BARS)
const hz=n=>440*2**((n-69)/12)

// Writes wrap around the end, so tails carry into the start and the loop has no seam.
function add(step,seconds,sample){
 const start=step*STEP,length=Math.round(seconds*RATE)
 for(let i=0;i<length;i++){
  const fade=Math.min(1,i/60,(length-i)/300)
  out[(start+i)%out.length]+=sample(i/RATE)*fade
 }
}
const square=(f,t,duty)=>(f*t)%1<duty?1:-1
const triangle=(f,t)=>1-4*Math.abs((f*t)%1-.5)
let seed=7
const noise=()=>(seed=(seed*16807)%2147483647)/1073741823.5-1

// Chords as MIDI roots and thirds: Em, C, G, D, then Em, C, Am, B.
const chords=[[40,3],[36,4],[43,4],[38,4],[40,3],[36,4],[45,3],[47,4]]
// Lead in eighth notes, 0 is a rest.
const lead=[
 [76,0,79,76,83,0,81,79],[76,0,72,76,79,0,76,72],[74,0,79,83,86,0,83,79],[81,0,78,74,78,81,86,0],
 [88,86,83,0,79,83,86,0],[84,0,79,76,79,84,88,0],[81,84,88,0,86,84,81,0],[83,0,87,0,90,87,83,78],
]
for(let bar=0;bar<BARS;bar++){
 const [root,third]=chords[bar%8],at=bar*16
 for(let s=0;s<16;s++){
  if(s%4===0)add(at+s,.14,t=>.55*Math.sin(2*Math.PI*(48*t+2.2*(1-Math.exp(-t*30))))*Math.exp(-t*22))
  if(s%8===4)add(at+s,.12,t=>.22*noise()*Math.exp(-t*28))
  if(s%2===1)add(at+s,.04,t=>.08*noise()*Math.exp(-t*90))
  if(s%2===0){
   const f=hz(root+(s%4===2?12:0))
   add(at+s,.17,t=>.26*triangle(f,t)*Math.exp(-t*6))
  }
  // Arpeggio joins on the second pass to lift the loop.
  if(bar>=8){
   const f=hz(root+24+[0,third,7,12][s%4])
   add(at+s,.09,t=>.05*square(f,t,.25)*Math.exp(-t*20))
  }
 }
 lead[bar%8].forEach((note,k)=>{
  if(note)add(at+k*2,.19,t=>.12*square(hz(note),t,.5)*Math.exp(-t*7))
 })
}

const peak=out.reduce((m,v)=>Math.max(m,Math.abs(v)),0),gain=.6/peak
const data=Buffer.alloc(44+out.length*2)
data.write('RIFF',0);data.writeUInt32LE(36+out.length*2,4);data.write('WAVEfmt ',8)
data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22)
data.writeUInt32LE(RATE,24);data.writeUInt32LE(RATE*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34)
data.write('data',36);data.writeUInt32LE(out.length*2,40)
out.forEach((v,i)=>data.writeInt16LE(Math.round(v*gain*32767),44+i*2))
writeFileSync(new URL('../public/sprint.wav',import.meta.url),data)
console.log('public/sprint.wav',(out.length/RATE).toFixed(1)+'s',data.length+' bytes')

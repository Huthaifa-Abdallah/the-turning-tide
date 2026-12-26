// Converts the chosen clips from Kenney's Interface Sounds (CC0) to mono WAV in public/ui, a format every browser plays.
// Usage: node tools/sounds.mjs "<unzipped Interface Sounds folder>/Audio"
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const src=process.argv[2],out=fileURLToPath(new URL('../public/ui',import.meta.url))
const pick={move:'select_002',press:'click_001',confirm:'confirmation_001',back:'back_003',open:'open_002',toggle:'toggle_001',page:'drop_003',error:'error_004'}
mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage();await p.goto('about:blank')
for(const [name,file] of Object.entries(pick)){
 const pcm=await p.evaluate(async b64=>{
  const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),a=await new OfflineAudioContext(1,44100,44100).decodeAudioData(bin.buffer)
  const n=a.length,mix=new Float32Array(n)
  for(let c=0;c<a.numberOfChannels;c++){const d=a.getChannelData(c);for(let i=0;i<n;i++)mix[i]+=d[i]/a.numberOfChannels}
  return [a.sampleRate,Array.from(mix,v=>Math.max(-32768,Math.min(32767,Math.round(v*32767))))]
 },readFileSync(src+'/'+file+'.ogg').toString('base64'))
 const [rate,data]=pcm,buf=Buffer.alloc(44+data.length*2)
 buf.write('RIFF',0);buf.writeUInt32LE(36+data.length*2,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22)
 buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(data.length*2,40)
 data.forEach((v,i)=>buf.writeInt16LE(v,44+i*2))
 writeFileSync(out+'/'+name+'.wav',buf)
 console.log(name,file,rate,data.length,buf.length)
}
await b.close()

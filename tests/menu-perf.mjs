import { chromium } from 'playwright-core'
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:1920,height:1080},serviceWorkers:'block'})
await p.addInitScript(()=>{
 window.framesPainted=0
 const fn=CanvasRenderingContext2D.prototype.drawImage
 CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
  if(this.canvas.id==='crowd' && args.length===2)window.framesPainted++
  return fn.call(this,src,...args)
 }
})
await p.goto(process.env.TEST_URL || 'http://127.0.0.1:4173')
await p.waitForTimeout(1800)
console.log(await p.evaluate(async()=>{
 const start=performance.now(),n=framesPainted
 await new Promise(r=>setTimeout(r,6000))
 return {characterFPS:((framesPainted-n)*1000/(performance.now()-start)).toFixed(1)}
}))
}finally{await b.close()}

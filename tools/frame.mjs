// Tints one frame from Kenney's Fantasy UI Borders (CC0) gold and writes public/ui/frame.png.
// Usage: node tools/frame.mjs "<pack>/PNG/Default/Border/panel-border-010.png"
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const src=process.argv[2],tint=process.argv[3]||'#f3cf7c'
const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage()
const data=await page.evaluate(async([b64,tint])=>{
 const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode()
 const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
 const c=cv.getContext('2d');c.drawImage(img,0,0);c.globalCompositeOperation='source-in';c.fillStyle=tint;c.fillRect(0,0,cv.width,cv.height)
 return [cv.width,cv.height,cv.toDataURL('image/png').split(',')[1]]
},[readFileSync(src).toString('base64'),tint])
writeFileSync(new URL('../public/ui/frame.png',import.meta.url),Buffer.from(data[2],'base64'))
console.log('frame',data[0]+'x'+data[1],tint)
await browser.close()

// Cuts generated sprite sheets into game sprites: removes the flat green background, trims each cell and writes public/quest/<name>.png.
// Usage: node tools/sprites.mjs            (reads art-src/higgsfield, the list below says what is in each sheet)
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const sheets=[
 // The first Ren sheet is kept only for its bat, now a cave hazard. An empty name skips a cell.
 ['rens-sheet.png',3,2,['','','','','','bat'],300],
 ['foes2-sheet.png',3,3,['ren','wisp','brute','howler','warden','beggle','gnasher','bloom','imp'],300],
 // This sheet came back on a dull green with an uneven grid, so it names its own cut lines and keys on the corner colour.
 ['items-sheet.png',3,3,['item-tonic','item-edge','item-quick','item-flame','item-mend','item-ward','','',''],160,{xs:[0,.27,.52,.78],ys:[0,.33,.63,1]}],
 // The arrow spell became Blade storm, so its picture was made again on its own.
 ['blades-icon.png',1,1,['item-storm'],160,{xs:[0,1],ys:[0,1]}],
 ['morrath.png',1,1,['morrath'],640],
 ['seventh.png',1,1,['seventh'],420],
 ['folk-sheet.png',3,2,['pim','stall','tobin','folk','cage','crate'],300],
 ['traps-sheet.png',3,2,['spikes','blade','rune','well','heart','pad'],300]
]
const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage()
const sheet=[]
for(const [file,cols,rows,names,max,cut] of sheets){
 const out=await page.evaluate(async([b64,cols,rows,max,cut])=>{
  const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode()
  const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
  const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0)
  const all=c.getImageData(0,0,cv.width,cv.height),d=all.data
  const [br,bg,bb]=d
  for(let i=0;i<d.length;i+=4){
   const r=d[i],g=d[i+1],b=d[i+2],other=Math.max(r,b)
   if(cut){
    // Keyed on distance from the corner colour, for a background that is not pure green.
    const far=Math.hypot(r-br,g-bg,b-bb),keep=Math.max(0,Math.min(1,(far-34)/36))
    d[i+3]=Math.round(255*keep);continue
   }
   // Pure green goes fully clear, greenish edge pixels become partly clear and lose their green cast.
   const key=Math.max(0,Math.min(1,(g-other-30)/70))
   if(g>110&&key>0){d[i+3]=Math.round(255*(1-key));d[i+1]=Math.min(g,other+20)}
  }
  c.putImageData(all,0,0)
  const cells=[]
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const x0=Math.round((cut?cut.xs[col]:col/cols)*cv.width),y0=Math.round((cut?cut.ys[row]:row/rows)*cv.height),w=Math.round((cut?cut.xs[col+1]:(col+1)/cols)*cv.width)-x0,h=Math.round((cut?cut.ys[row+1]:(row+1)/rows)*cv.height)-y0
   const cell=c.getImageData(x0,y0,w,h).data
   let l=w,t=h,r=0,b=0
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(cell[(y*w+x)*4+3]>40){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}
   const tw=r-l+1,th=b-t+1,scale=Math.min(1,max/Math.max(tw,th))
   const o=document.createElement('canvas');o.width=Math.round(tw*scale);o.height=Math.round(th*scale)
   const oc=o.getContext('2d');oc.imageSmoothingQuality='high';oc.drawImage(cv,x0+l,y0+t,tw,th,0,0,o.width,o.height)
   cells.push([o.width,o.height,o.toDataURL('image/png').split(',')[1]])
  }
  return cells
 },[readFileSync('art-src/higgsfield/'+file).toString('base64'),cols,rows,max,cut||null])
 out.forEach(([w,h,data],k)=>{if(!names[k])return;writeFileSync('public/quest/'+names[k]+'.png',Buffer.from(data,'base64'));sheet.push([names[k],w,h,data])})
}
// A contact sheet on a dark ground, to judge the cut-outs by eye. Pass a path to write it.
if(process.argv[2]){
 const png=await page.evaluate(async list=>{
  const cv=document.createElement('canvas');cv.width=1500;cv.height=700
  const c=cv.getContext('2d');c.fillStyle='#16203c';c.fillRect(0,0,1500,700);c.fillStyle='#cfe0ff';c.font='14px sans-serif'
  let x=10,y=10,rowH=0
  for(const [name,w,h,data] of list){
   const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
   const s=Math.min(1,210/h),dw=w*s,dh=h*s
   if(x+dw>1490){x=10;y+=rowH+26;rowH=0}
   c.drawImage(img,x,y,dw,dh);c.fillText(name+' '+w+'×'+h,x,y+dh+15);x+=dw+14;rowH=Math.max(rowH,dh)
  }
  return cv.toDataURL('image/png').split(',')[1]
 },sheet)
 writeFileSync(process.argv[2],Buffer.from(png,'base64'))
}
console.log(sheet.map(v=>v[0]+' '+v[1]+'x'+v[2]).join(', '))
await browser.close()

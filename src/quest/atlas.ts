// The map of the whole climb. It is drawn from the stages themselves, so every turn, fork, side cave and tunnel on it is one the party walks,
// and each stage begins at the camp where the last one ended: eight stages, one road.
import {build,under,STAGES,T,DEPTH,type World} from './world.ts'
import {stages,stations} from './story.ts'
type Pt=number[]
// One stage on the map: its road, the ways that leave it and come back, the parts that run in the dark, and where it starts and ends.
type Trail={main:Pt[],sides:Pt[][],dark:Pt[][],start:Pt,end:Pt}
// The road of a stage as a line of points in the order it is walked, in the stage's own measure.
function survey(w:World){
 const main:Pt[]=[],sides:Pt[][]=[],dark:Pt[][]=[]
 w.legs.forEach((l,k)=>{
  const mine=w.solids.filter(r=>r[4]===k&&r[2]>T&&r[5]!==1&&!r[6]).sort((a,b)=>(a[0]-b[0])*l.dir)
  for(const r of mine){const a=[r[0],r[1]],b=[r[0]+r[2],r[1]];if(l.dir>0)main.push(a,b);else main.push(b,a)}
  // The high way of a fork: up from the road, along the shelf and down again.
  const high=w.solids.filter(r=>r[4]===k&&r[6]===1).sort((a,b)=>(a[0]-b[0])*l.dir)
  let run:Pt[]=[]
  const close=()=>{
   if(!run.length)return
   const a=run[0],b=run[run.length-1],ax=a[0]-l.dir*210,bx=b[0]+l.dir*170
   sides.push([[ax,under(w,ax,a[1]+60)],...run,[bx,under(w,bx,b[1]+60)]]);run=[]
  }
  for(const r of high){
   const a=[r[0],r[1]],b=[r[0]+r[2],r[1]],from=l.dir>0?a:b
   if(run.length&&Math.abs(from[0]-run[run.length-1][0])>420)close()
   if(l.dir>0)run.push(a,b);else run.push(b,a)
  }
  close()
 })
 // A side cave: down the well, along under the road and back up on the spring.
 for(const r of w.solids)if(r[6]===3)sides.push([[r[0]+204,r[1]-DEPTH],[r[0]+204,r[1]],[r[0]+r[2]-166,r[1]],[r[0]+r[2]-166,r[1]-DEPTH]])
 // Tunnels. A stage that is dark from end to end is all one.
 for(const d of w.darks){
  if(d[1]-d[0]>50000)dark.push(main)
  else dark.push([[d[0],d[3]-40],[d[1],d[3]-40]])
 }
 return {main,sides,dark}
}
let made:Trail[]|null=null,size=[720,330]
// Lays the eight stages end to end. Each is drawn narrower than it is long, and turned to run whichever way keeps the road on the sheet,
// so the whole climb winds up the mountain like the road it is.
function lay(){
 if(made)return made
 const worlds=Array.from({length:STAGES},(_,k)=>build(k,1,0))
 const rise=worlds.reduce((a,w)=>a+w.spawn[1]-w.exitY,0),sy=238/rise,L=52,R=668
 let X=74,Y=296,last=-1
 made=worlds.map(w=>{
  const {main,sides,dark}=survey(w),sx=(86+(w.w-w.x0)*.02)/(w.w-w.x0)
  // The better of the two ways to face: the one that strays least off the sheet. A tie goes against the stage before, to make a zigzag.
  const over=(sign:number)=>main.reduce((a,p)=>{const x=X+sign*(p[0]-w.spawn[0])*sx;return Math.max(a,L-x,x-R)},0)
  const a=over(1),b=over(-1),sign=Math.abs(a-b)<4?-last:a<b?1:-1
  last=sign
  const put=(p:Pt)=>[X+sign*(p[0]-w.spawn[0])*sx,Y+(p[1]-w.spawn[1])*sy]
  const out={main:main.map(put),sides:sides.map(s=>s.map(put)),dark:dark.map(s=>s.map(put)),start:[X,Y],end:put([w.exit,w.exitY])}
  ;[X,Y]=out.end
  return out
 })
 return made
}
const path=(pts:Pt[])=>pts.map((p,k)=>(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('')
// done is how many stages are cleared, at is the stage the party stands before, tints are the party's colours.
export function atlas(done:number,at:number,tints:string[]){
 const trails=lay(),[W,H]=size,all=trails.flatMap(t=>t.main),top=trails[STAGES-1].end
 // The mountain is piled round the road: every point of it holds up a slope on both sides, so the rock is always wider than the road it carries.
 const left:Pt[]=[],right:Pt[]=[]
 for(let y=top[1]-10;y<=H+20;y+=9){
  let lo=1e9,hi=-1e9
  for(const p of all)if(p[1]<=y+12){const d=Math.max(0,y-p[1])*.8+34;lo=Math.min(lo,p[0]-d);hi=Math.max(hi,p[0]+d)}
  const rough=Math.sin(y*.37)*5+Math.sin(y*.11)*7
  left.push([lo+rough,y]);right.push([hi-rough,y])
 }
 const hill='M'+left[left.length-1][0].toFixed(0)+' '+(H+20)+left.slice().reverse().map(p=>'L'+p[0].toFixed(0)+' '+p[1].toFixed(0)).join('')+'L'+(top[0]-10)+' '+(top[1]-24)+'L'+top[0]+' '+(top[1]-40)+'L'+(top[0]+12)+' '+(top[1]-22)+right.map(p=>'L'+p[0].toFixed(0)+' '+p[1].toFixed(0)).join('')+'L'+right[right.length-1][0].toFixed(0)+' '+(H+20)+'Z'
 const stars=[[40,40],[210,28],[130,70],[396,22],[470,64],[560,30],[690,60],[620,96],[30,130],[300,48]].map(([x,y],k)=>'<rect x="'+x+'" y="'+y+'" width="'+(k%3?2:3)+'" height="'+(k%3?2:3)+'" fill="#ffe9b8" opacity="'+(.35+k%3*.2)+'"/>').join('')
 let roads='',marks=''
 trails.forEach((t,k)=>{
  const cleared=k<done,now=k===at&&!cleared,col=cleared?'#ff8a4a':now?'#9bf7f3':'#6a7a9c',dash=cleared||now?'':' stroke-dasharray="2 6"'
  const draw=(d:string,wd:number,c:string,extra='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+wd+'" stroke-linecap="round" stroke-linejoin="round"'+extra+'/>'
  roads+=draw(path(t.main),7,'#050a1c')+t.sides.map(s=>draw(path(s),5,'#050a1c')).join('')
  roads+=t.sides.map(s=>draw(path(s),1.8,col,' opacity=".8"'+dash)).join('')+draw(path(t.main),3,col,dash)
  // Where the road runs under rock it is drawn as a row of dark stitches.
  roads+=t.dark.map(s=>draw(path(s),3.4,'#050a1c',' stroke-dasharray="5 4"')).join('')
 })
 const station=(p:Pt,k:number,last:boolean,away=1)=>{
  const st=stages[Math.min(k,STAGES-1)],hue=last?'#ff7ab0':st.rock[1],cleared=last?done>=STAGES:k<done,now=!last&&k===at&&!cleared,side=p[0]>W-120?-1:p[0]<110?1:away
  return '<g class="st '+(cleared?'done':now?'here':'far')+'" transform="translate('+p[0].toFixed(1)+' '+p[1].toFixed(1)+')"><title>'+(last?'The summit':'Stage '+(k+1)+' · '+st.name+' · '+st.trial)+'</title>'+
   (now?'<circle class="now" r="17" fill="none" stroke="#9bf7f3" stroke-width="2.5"/>':'')+
   '<circle r="12.5" fill="#050a1c"/><circle class="disc" r="10" fill="'+hue+'"/>'+
   (last?'<path d="M-6 4L-5 -4L-2 0L0 -6L2 0L5 -4L6 4Z" fill="#0a0f24"/>':'<text y="4.6" text-anchor="middle" font-size="12.5" font-weight="900" fill="#0a0f24">'+(k+1)+'</text>')+
   '<circle r="12.5" fill="none" stroke="'+(cleared?'#ff8a4a':now?'#9bf7f3':'#5a6a8a')+'" stroke-width="2.2"/>'+
   (cleared&&!last?'<circle cx="10" cy="-10" r="5.6" fill="#ff8a4a" stroke="#050a1c" stroke-width="1.6"/><path d="M7.4 -10l1.9 2L12.8 -12.2" fill="none" stroke="#2f1a12" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>':'')+
   // Whoever is in the party stands at the station ahead, in their own colours.
   (now?tints.map((c,n)=>'<circle cx="'+((n-(tints.length-1)/2)*11)+'" cy="-24" r="4.6" fill="'+c+'" stroke="#050a1c" stroke-width="1.8"/>').join(''):'')+
   '<text class="nm" x="'+side*18+'" y="4.5" text-anchor="'+(side>0?'start':'end')+'">'+(last?'Summit':stations[k][0])+'</text></g>'
 }
 // A name stands on the side its road does not leave by.
 trails.forEach((t,k)=>marks+=station(t.start,k,false,(t.main.find(p=>Math.abs(p[0]-t.start[0])>24)||t.end)[0]>t.start[0]?-1:1))
 marks+=station(top,STAGES,true)
 return '<svg class="qmap" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="The road up Mount Hollowhorn, one road through all '+STAGES+' stages. '+done+' cleared."><defs><linearGradient id="qsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141f52"/><stop offset="1" stop-color="#050a1c"/></linearGradient>'+
  '<linearGradient id="qhill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27356e"/><stop offset="1" stop-color="#0d1533"/></linearGradient></defs>'+
  '<rect width="'+W+'" height="'+H+'" fill="url(#qsky)"/>'+stars+'<circle cx="84" cy="52" r="20" fill="#ffe9b8"/><circle cx="93" cy="45" r="18" fill="#131d4e"/>'+
  '<path d="'+hill+'" fill="url(#qhill)" stroke="#3a4a86" stroke-width="1.5"/>'+
  '<path d="M'+(top[0]-10)+' '+(top[1]-24)+'L'+top[0]+' '+(top[1]-40)+'L'+(top[0]+12)+' '+(top[1]-22)+'L'+(top[0]+5)+' '+(top[1]-26)+'L'+(top[0]+1)+' '+(top[1]-20)+'L'+(top[0]-4)+' '+(top[1]-27)+'Z" fill="#dfe9ff" opacity=".9"/>'+
  roads+marks+'</svg>'
}

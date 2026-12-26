import {writeFileSync} from 'node:fs'
function requireTrace(n:number,frames:number[][]){
 writeFileSync(process.env.REPLAYS+'/'+n+'.json',JSON.stringify(frames))
}
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {belfry,maps,scene,profile,tier} from '../src/maps.ts'
import {create,tick,LEFT,RIGHT,JUMP,USE,WARD,DASH,type State} from '../src/sim.ts'

// Plan routes with only player actions. Search takeoff timings and dash windows.
// Each tuple requests a grounded landing. Recheck the winning inputs from spawn.
type Target=[number,number,string?]
type Route=[number,(Target|string)[]][]
const A=(...args:(Target|string)[]):[number,(Target|string)[]]=>[0,args]
const B=(...args:(Target|string)[]):[number,(Target|string)[]]=>[1,args]
const routes:Route[]=[
 [A([360,643],'e'),B([921,643],'e',[805,572],[660,501],[484,432],[360,432],[281,358],[173,358],[113,282],[117,202]),A([491,572],[638,501],[795,432],[920,432],[1012,358],[1109,358],[1170,282],[1160,202])],
 [B([800,642]),A('push',[393,642],[580,642],'lift',[869,402],'e',[914,402],[1080,402],[1190,332],[1045,264],[1014,194]),B([610,642],'lift',[906,402],[1087,402],[1182,332],[1040,264],[1174,194])],
 [A([394,635],[531,562],[466,489]),B([890,635],[747,562],[815,489],'swap',[908,489],[965,418],[1074,418],[1195,348],'e'),A([371,489],[327,418],[204,418],[82,348],'e',[148,348],[237,277],[81,206]),B([1135,348],[1032,277],[1195,206])],
 [A('push'),B([218,330],[483,330],[715,330],'e',[847,330],'lift',[1014,195],[1177,125]),A([416,643],[688,643],[760,643],[997,475],[1178,412])],
 [A([230,644],[515,644]),B([1051,644],[767,644],'swap',[608,475],[708,475],[930,408],[1000,408],'e',[1165,338],[1042,263]),A([680,475],[577,475],[343,408],[274,408],'e',[120,338],[246,263],[92,190]),B([1185,190])],
 [A([166,640],[328,640],[398,640]),B([168,640],[325,640],[460,640],[724,640],[882,640],'e',[933,640],[1110,640],[1195,640],'lift',[1097,398],'pull',[814,398],[552,398],[431,398],[286,240],[238,183]),A([460,640],[723,640],[931,640],[1111,640],[1186,640],'lift',[982,398],[789,398],[549,398],[431,398],[302,240],[89,183])],
 [A([456,643],[463,497],'e'),B([819,643],[819,497],'e',[642,351],[223,312],[84,172]),A([638,351],[1056,312],[1211,172])],
 [A([194,645],[567,645]),B([1085,645],[714,645],'swap',[875,501],[1176,357],'e'),A([412,501],'e',[108,357],'e',[106,180]),B([1183,180])],
 [A([293,644],'e'),B([330,644],[624,644],[841,644],'e',[1091,644],[1085,500],[761,485],[514,485],[192,439],[111,439],'e',[393,299],[708,299],[1070,155]),A([331,644],[629,644],[865,644],[1074,644],[1090,500],[750,485],[502,485],[196,439],[405,299],[734,299],[1198,155])],
 [A([422,640],[534,499],'e',[239,349],'e','cool',[98,169]),B([868,640],[729,499],[1030,349],'e','cool',[1180,169])],
 [A('push',[458,640],[805,640],[1143,640],[1091,493],[754,484],[492,484],[120,455],[115,455,'key'],[385,312],[704,307],[1129,161]),B([467,640],[806,640],[1128,640],[1090,493],[746,484],[504,484],[408,312],[711,307],[1198,161])],
 [A([200,644],[552,644]),B([1082,644],[721,644],'swap',[873,501],[1184,360],'e'),A([375,501],'e',[84,360],'e','cool',[506,300],[641,300],[719,138]),B('cool',[759,300],[642,300],[557,138])],
 [A([161,304],[349,304],'e',[643,304],[859,304],[928,304],[1112,304],[1202,304])],
 [A('push',[424,304],[700,304],[818,304],[1121,304],[1205,304])],
 [A([221,304],'e',[288,304],[630,304],[926,304],[1200,304])],
 [A([175,304],[382,198],[608,260],[713,260],[949,304],[1150,304],[1206,304])],
 [A([165,304],'e',[318,304],[545,240],[753,240],[951,304],[1140,304],[1206,304])],
 [A([181,304],[561,208],'e',[867,304],[1082,304],[1204,304])],
 [A([187,304],[448,169],[712,224],[821,224],[1055,304],[1206,304])],
 [A([378,646],[494,503],...Array(5).fill('e')),B([885,646],[779,503],...Array(3).fill('e'),'charge',[1032,354],[1178,183]),A([201,354],[88,183],'next',
   [211,521],[395,367]),B([1052,521],[889,367],'drums',[736,260],[743,169]),A([545,260],[535,169])],
 [A([218,646],[539,591],[298,442]),B([1062,646],[726,591],[978,442],'e','e','charge',[753,292],[734,173]),A([521,292],[548,173],'next','push',[438,643],[799,643],'e'),
  B([251,335],[524,335],[722,335],'e','e','charge',[985,198],[1196,152]),A([1103,507],[1194,432],'next',[379,646],[562,510]),
  B([906,646],[716,510],'e','charge',[931,353],[1183,183]),A([343,353],[92,183])],
 [A([109,646],[287,646],[510,522],[208,368],...Array(6).fill('e')),B([1176,646],[985,646],[786,522],[1067,368],...Array(4).fill('e'),'charge',[785,243],[723,158]),A([501,243],[563,158],'next',[341,648]),
  B([392,648],[730,648],[898,648],'e',[1133,648],[1151,500],[774,466]),A([382,648],[704,648],[889,648],[1131,648],[1160,500],[796,466],[575,466],[266,348],'drums',[621,301],[721,301],[1168,174]),B([725,301],[1010,174],'next'),
  A([206,534],[413,379]),B([1075,534],[863,379],'e','e','charge',[1121,282],[1183,183]),A([167,282],[87,183],'next',[213,646],[531,646],[361,500],[71,352],...Array(6).fill('e')),
  B([1074,646],[751,646],[934,500],[1206,352],...Array(5).fill('e'),'charge','cool',[830,295],[734,156]),A([452,295],[552,156])]
]
routes[maps.indexOf(belfry)]=[
 A([314,660],[422,590],[565,520]),
 B([966,660],[858,590],[715,520],'swap',[858,450],[1000,380],[1075,380],'e',[1166,310],[1023,240],[820,170]),
 A([422,450],[280,380],[205,380],'e',[114,310],[257,240],[460,170])
]
function route(level:number,seed=337){
 let s=create(level,1,0,seed)
 const frames:number[][]=[]
 function step(a:number,b:number){tick(s,[a,b]);frames.push([a,b])}
 while(s.count)step(0,0)
 for(const [i,cmds] of Array(maps[level].laps||1).fill(routes[level]).flat() as Route){
  for(const cmd of cmds){
   if(s.finish===30)break
   if(typeof cmd==='string'){
    if(['next','charge','drums'].includes(cmd)){
     const n=cmd==='drums'?USE:0,part=s.part
     for(let j=0;j<(n?92:35);j++)step(n,n)
     if(cmd==='next')assert.equal(s.part,part+1)
     else assert.equal(s.flags.paired,1)
     step(0,0);continue
    }
    const mask=cmd==='pull'?LEFT:cmd==='push'?RIGHT:cmd==='swap'||cmd==='e'?USE:0
    const n=cmd==='pull'||cmd==='push'?240:cmd==='e'?1:cmd==='swap'?20:cmd==='lift'?120:170
    for(let j=0;j<n;j++)step(i===0||cmd==='swap'?mask:0,i===1||cmd==='swap'?mask:0)
    step(0,0);continue
   }
   const [x,y,k]=cmd,source=s,p=source.p[i],diff=x-p.x
   let best=Infinity,chosen:number[][]=[],win:State|undefined
   const moves=[-1,0,3,6,9,12,17,22,28,34,42,51,62,74,87,98]
   const patterns=[[0,0],[17,0],[10,0],[23,0],[0,17],[17,9],[17,29],[20,4],[21,36],[12,17],[16,42],[18,51],[24,46]]
   OUT:for(const delay of [0,28,57,86,122,158]){
    for(const j of moves){
     if(j>0&&j>Math.abs(diff)/4+7)break
     for(const [jump2,dash] of patterns){
      if(j===-1&&(jump2||dash)||jump2&&maps[level].gear<2||dash&&maps[level].gear<1)continue
      const candidate=structuredClone(source),run:number[][]=[]
      for(let n=-delay;n<250;n++){
       const q=candidate.p[i],r=n-j
       let mask=0
       if(n>=0){
        const dx=x-q.x-q.dx*(q.ground?2:3)
        mask=dx>1?RIGHT:dx< -1?LEFT:0
        if(j>=0&&r>=0&&(!jump2||r!==jump2-1))mask|=JUMP
        if(dash&&r===dash)mask|=DASH
        if(k==='key'&&n===0)mask|=JUMP
        if(maps[level].gear===3&&scene(candidate).items.some(o=>(o.k==='beam'&&Math.abs(o.x-q.x)<89&&o.y-q.y>=-40&&o.y-q.y<o.h)||(candidate.level===21&&candidate.part===2&&o.k==='saw'&&Math.abs(o.x-q.x)<115&&Math.abs(o.y-q.y)<48)))mask|=WARD
       }
       const frame=i?[0,mask]:[mask,0];tick(candidate,frame);run.push(frame)
       if(candidate.dead||candidate.p[i].down||candidate.attempt!==1)break
       if(n>0&&Math.abs(q.x-x)<10&&q.ground&&Math.abs(q.y-y)<5&&Math.abs(q.dx)<2&&(k!=='key'||candidate.flags.c)||candidate.finish===30||candidate.p[i]!==q&&candidate.flags.lap0>0){
        const score=run.length+Math.abs(q.x-x)
        if(score<best){best=score;chosen=run;win=candidate}
        if(best<Math.abs(diff)/4+65+delay)break OUT
        break
       }
       if(n>25&&q.ground&&q.dx===0&&n>j&&Math.abs(q.x-x)>50&&q.x===p.x)break
      }
     }
    }
    if(win)break
   }
   if(!win)throw Error('P'+i+' at '+[p.x,p.y]+' cannot reach '+cmd+' flags '+JSON.stringify([s.flags,s.rails]))
   s=win
   frames.push(...chosen)
   step(0,0);step(0,0);step(0,0)
  }
 }
 for(let j=0;j<32;j++)step(0,0)
 assert.equal(s.finish,30,JSON.stringify([s.p,s.flags]))
 const replay=create(level,1,0,seed)
 for(const f of frames)tick(replay,f)
 assert.deepEqual(s,replay)
 if(maps[level].race){
  assert.equal(s.winner,0)
  const challenger=create(level),both=create(level)
  for(const [run] of frames){tick(challenger,[0,run]);tick(both,[run,run])}
  assert.equal(challenger.winner,1)
  assert.equal(both.winner,2)
 }
 if(process.env.REPLAYS&&seed===337)requireTrace(level,frames)
 return frames
}
maps.forEach((m,i)=>!m.arena&&test(m.name,()=>{if(!process.env.ONLY||process.env.ONLY.split(',').includes(String(i+1)))route(i)}))
for(const seed of [0,9517,65535])test('Complete all three Archive routes with blade seed '+seed,()=>{
 for(let n=19;n<=21;n++)route(n,seed)
})
test('Codename validation and tiers',()=>{
 assert.equal(profile(0,{name:'<Ice> & Moon'}).name,'Ice  Moon')
 assert.deepEqual([1,1.5,2].map(v=>tier(1,v*maps[1].par*60)),['Diamond','Gold','Iron'])
})

test('Race falls reset only the affected player and their own devices',()=>{
 const s=create(13)
 for(let t=0;t<180;t++)tick(s,[RIGHT,RIGHT])
 assert.equal(s.t,0)
 s.p[0].x=554;s.p[0].y=348;s.p[0].v=6
 s.flags.u=1;s.flags.v=1
 const lower=maps[13].items.findIndex(o=>o.id==='v'&&o.k==='cart')
 s.rails[lower]=318
 tick(s,[0,RIGHT])
 assert.ok(s.p[0].down)
 assert.equal(s.flags.u,0)
 assert.equal(s.flags.v,1)
 for(let j=0;j<46;j++)tick(s,[0,0])
 assert.equal(s.p[0].x,56)
 assert.ok(s.p[1].x>56)
})
test('Thorns hit the leading edge, reset both, and keep the clock running',()=>{
 const s=create(0)
 s.p[0].x=192;s.p[0].y=358
 tick(s,[0,0]);assert.ok(s.dead)
 for(let j=0;j<38;j++)tick(s,[0,0])
 assert.equal(s.t,39);assert.equal(s.attempt,2);assert.equal(s.p[0].x,62)
})
test('Air abilities require gear. A ward expires and has a cooldown.',()=>{
 const q=create(0),p=create(9)
 for(const s of [q,p])tick(s,[RIGHT|DASH|WARD,0])
 assert.equal(q.p[0].dash+q.p[0].ward,0)
 assert.ok(p.p[0].dash&&p.p[0].ward)
 for(let j=0;j<52;j++)tick(p,[0,0])
 tick(p,[WARD,0]);assert.equal(p.p[0].ward,0)
})
test('Pushing a cart into its stop cannot walk the character through it',()=>{
 const s=create(1)
 for(let j=0;j<300;j++)tick(s,[RIGHT,0])
 assert.equal(s.p[0].x,334)
 assert.ok(s.flags.a)
})
test('Both players must consent on distinct shrines',()=>{
 const s=create(2)
 for(const p of s.p){p.x=468;p.y=489}
 for(let i=0;i<30;i++)tick(s,[USE,USE])
 assert.equal(s.swap,0)
 s.p[1].x=812
 for(let i=0;i<17;i++)tick(s,[USE,USE])
 assert.equal(s.p[0].el,0)
 tick(s,[USE,USE])
 assert.equal(s.p[0].el,1)
 for(let i=0;i<36;i++)tick(s,[USE,USE])
 assert.equal(s.p[0].el,1)
})

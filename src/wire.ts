import type {State,Player} from './sim.ts'
// Version 3. Each packet stands alone so congested sockets can skip frames.
const pack=(p:Player)=>[p.x,p.y,p.v,p.dx,p.face,p.air,p.buffer,p.last,p.el,p.dash,p.ward,p.rest,p.down,p.support,+p.ground|(+p.spent<<1)|(+p.twice<<2)]
const unpack=(a:number[]):Player=>({x:a[0],y:a[1],v:a[2],dx:a[3],face:a[4],air:a[5],buffer:a[6],last:a[7],el:a[8],dash:a[9],ward:a[10],rest:a[11],down:a[12],support:a[13],ground:!!(a[14]&1),spent:!!(a[14]&2),twice:!!(a[14]&4)})
export function encode(s:State,a:number,b:number,votes:number){return JSON.stringify([a,b,s.level,s.epoch,s.t,s.part,s.seed,s.attempt,s.dead,s.count,s.finish,s.winner,s.swap,+s.armed,+!!s.checkpoint,votes,pack(s.p[0]),pack(s.p[1]),s.flags,s.rails,s.speed,s.bolts])}
export function decode(v:any[]){const s:State={level:v[2],epoch:v[3],t:v[4],part:v[5],seed:v[6],attempt:v[7],dead:v[8],count:v[9],finish:v[10],winner:v[11],swap:v[12],armed:!!v[13],checkpoint:null,p:[unpack(v[16]),unpack(v[17])],flags:v[18],rails:v[19],speed:v[20],bolts:v[21]}
 return {type:'state',s,phase:'play',ack:[v[0],v[1]],votes:[!!(v[15]&1),!!(v[15]&2)],cp:!!v[14]}}
export function predictCopy(s:State):State{return {...s,p:[{...s.p[0]},{...s.p[1]}],flags:{...s.flags},rails:{...s.rails},speed:{...s.speed},bolts:s.bolts.map(b=>[...b])}}


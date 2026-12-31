// The scene that opens a new climb: the night Princess Glacier was taken. It is watched, not played, in pictures of its own that look
// nothing like the road. The leader of the party clicks it on: every line waits to be read, and at some moments a click does something,
// a knock, a dodge, a blow of the hammer, a pull on the bell rope. This file is the script. The rules that step through it are in sim.ts
// and the pictures are painted in intro.ts.
export const SAY=0,AUTO=1,DO=2,DODGE=3,MASH=4
// The pictures the scene cuts between.
export const STREET=0,ROOM=1,DOOR=2,DUEL=3,CHASE=4,RIDGE=5,BELL=6,TITLE=7
// One beat. who speaks a line: a name from the story's speakers, '#1' for Vulcan, 'a' for the party's first champion, '' for the teller.
// text is the line, or what the click does. alt is said instead when Vulcan is not one of the party. n is how many clicks a beat wants,
// len how long it runs or how long its last click is watched. on and hit name the sounds of the beat's start and of each click.
export type Beat={shot:number,kind:number,who:string,text:string,alt?:string,n:number,len:number,on?:string,hit?:string}
const say=(shot:number,who:string,text:string,alt?:string,on?:string):Beat=>({shot,kind:SAY,who,text,alt,n:0,len:0,on})
const auto=(shot:number,len:number,on?:string):Beat=>({shot,kind:AUTO,who:'',text:'',n:0,len,on})
const act=(shot:number,text:string,n:number,len:number,hit?:string):Beat=>({shot,kind:DO,who:'',text,n,len,hit})
export const beats:Beat[]=[
 say(STREET,'','The valley, close to midnight. Ripple had a fever, and Princess Glacier would not sleep until she had seen him.'),
 say(STREET,'glacier','Wait for me here, Vulcan. I will not be long.'),
 say(STREET,'#1','Take your time, princess. I have the watch.'),
 act(STREET,'Knock on the door',1,110,'device'),
 say(ROOM,'ripple','It is only a fever. You should not be out so late.'),
 act(ROOM,'Cool his brow',1,120,'seal'),
 say(ROOM,'ripple','Cold… that is better.'),
 say(ROOM,'glacier','Sleep, little one. The valley is quiet tonight.'),
 say(DOOR,'glacier','He will be well by morning. Let us go home.'),
 auto(DOOR,190,'gate'),
 say(DOOR,'#1','The lamps. Princess, get behind me.'),
 act(DOOR,'Raise the hammer',1,70,'swing'),
 auto(DOOR,250,'fall'),
 say(DOOR,'glacier','Vulcan! They are all around me!'),
 auto(DUEL,150,'gate'),
 say(DUEL,'#1','Out of my way!'),
 {shot:DUEL,kind:DODGE,who:'',text:'Dodge!',n:1,len:150,on:'alert'},
 act(DUEL,'Strike!',3,46,'heavy'),
 say(DUEL,'glacier','Vulcan! Help me!'),
 {shot:DUEL,kind:DODGE,who:'',text:'Dodge!',n:1,len:130,on:'alert'},
 {shot:DUEL,kind:MASH,who:'',text:'Finish it!',n:8,len:120,hit:'hit'},
 say(CHASE,'#1','Let her go!'),
 act(CHASE,'Run!',4,50,'dash'),
 auto(RIDGE,220,'gate'),
 say(RIDGE,'#1','That shape on the ridge. I know that shape.'),
 say(RIDGE,'#1','Morrath. The seventh. He is alive.'),
 say(RIDGE,'king','Run home, smith. Bring them all. You have until the sun.'),
 say(RIDGE,'#1','The sun. Rens burn in daylight. Whatever he wants with her, he must do it before dawn.'),
 act(BELL,'Ring the bell',3,80,'bell'),
 say(BELL,'#1','Morrath has her on Hollowhorn. I am going back up. Who is with me?','Morrath has her on Hollowhorn. The big one broke my arm. Go. Go now!'),
 say(BELL,'a','Then we have one night. We bring her back before the sun comes up.'),
 auto(TITLE,260,'win')]
// The words of a beat for this party: Vulcan speaks differently when he is not one of those who climb.
export const wordsOf=(party:number[],b:Beat)=>b.alt&&!party.includes(1)?b.alt:b.text
// What has already happened by a given beat, for the painter: the first beat of each kind of moment.
export const first=(shot:number)=>beats.findIndex(b=>b.shot===shot)

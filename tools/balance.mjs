import {Game,Lane} from '../src/game.js'
// Each policy sets an intended lane only at its reaction interval. Travel,
// crossing the centre, settling and shooting through the centre use live game rules.
export function play(strategy='mix',mode=1,level=0,seed=2026,lag=.32,speed=.88,track=false){
 let back=0
 const events=[],g=new Game((k,a)=>{
  if(k==='reward'&&a.depth)back++
  if(!track||!['damage','reward','finish','row','dodge','warn','slam','lost'].includes(k))return
  events.push([+g.time.toFixed(1),k,a?.kind??a??'',g.hp,g.armor,g.team,g.gun,g.tank,g.moves].join(' '))
 },mode,seed,level),lane=new Lane(.45)
 const dt=1/60;let x=0,n=0,next=0,target=0,last=-1,length=0
 const out=[]
 for(let i=0;i<3;i++){
  g.start();next=0
  while(g.state==='run'&&n++<18000){
   if((next-=dt)<=0){
    next=lag
    const near=g.nearest(null),boss=g.boss,warning=g.warning
    const boxes=g.crates.filter(c=>c.hp>0&&c.hp/g.supplyPower/g.rate<g.duration-g.elapsed+.25)
    const value=c=>({
     pair:6,squad:7,double:g.team>=3?7:3.5,tank:g.tank?3.8:6.4,
     heal:g.hp<64?7:g.armor<20?2:1,shield:g.armor<20?3.6:1,
     rapid:4.1,freeze:3.2,boost:3.9,emp:3.3
    }[c.kind]??(g.gun?1.3:7))
    const score=c=>value(c)/(.65+c.hp/g.supplyPower/g.rate+Math.abs(c.lane-lane.value)*.38)
    boxes.sort((a,b)=>score(b)-score(a))
    const depth=strategy==='early'?13:strategy==='greedy'?6.7:10
    const urgent=near&&near.type!==5&&near.z>-depth
    const loot=boxes.find(c=>value(c)>=3)
    let pick=urgent?near.lane:loot&&(!boss||g.elapsed<1.7)?loot.lane:near?near.lane:boxes[0]?.lane??0
    if(strategy==='fight')pick=near?.lane??0
    if(strategy==='rush')pick=boxes[0]?.lane??near?.lane??0
    if(warning&&warning.left<1.85&&(warning.lane===pick||warning.other===pick)){
     pick=warning.other===9?(pick===0?(boxes[0]?.lane||-1):0):-warning.lane-warning.other
    }
    if(strategy==='still')pick=0
    if(target!==pick&&(g.time-last>.45||warning||urgent)){
     target=pick;last=g.time
    }
   }
   let step=Math.min(dt*speed,Math.max(-dt*speed,target*.53-x))
   length+=Math.abs(step);x+=step
   g.tick(dt,lane.move(x,dt))
  }
  out.push([g.state,g.hp,g.armor,g.team,g.gun,g.tank,g.moves,g.boxes,g.kills,Math.round(g.time)].join(' '))
  if(g.state==='lost')break
 }
 return {out,g,events,length,back}
}
if(process.argv[1]?.endsWith('balance.mjs'))for(const s of ['mix','fight','rush','still'])for(let i=0;i<5;i++)console.log(s,i,play(s,1,i).out)

import {Game,weapons} from '../src/game.js'
// Controlled comparisons use the production wave generator. Remove the crate lanes,
// the crowd can still get through. Exclude tanks, perks, bonus fire and aid.
for(let gun=0;gun<7;gun++){
 let crowd=0,shield=0,core=0,loss=0
 for(let seed=0;seed<24;seed++){
  const g=new Game(()=>{},1,300+seed,0);g.start();g.row=3;g.units=[];g.load()
  g.team=3;g.gun=gun;g.crates=[];g.follow=2;g.reservesSent=2
  for(let i=0;i<4*90;i++)g.tick(1/90,g.threat)
  crowd+=g.kills
  for(let i=0;i<4.2*90;i++)g.tick(1/90,g.threat)
  loss+=100-g.hp
  g.state="run";g.units=[];g.heat=g.fire=0;g.elapsed=0;g.spawn(6,0,0,14,0,10,1)
  const t=g.time
  while(g.state==="run"&&g.nearest(0)&&g.time<t+4)g.tick(1/90,0)
  shield+=g.time-t
  g.state="run";g.units=[];g.heat=g.fire=0;g.elapsed=0;g.spawn(5,0,0,18,0,1500,6);g.boss.age=18;g.strike=120
  for(let i=0;i<360;i++)g.tick(1/90,0)
  core+=1500-g.boss.hp
 }
 console.log(weapons[gun],...[crowd,loss,shield,core].map(n=>(n/24).toFixed(2)))
}

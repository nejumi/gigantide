import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,Lane,space,upgrades} from '../src/game.js'
import {play} from '../tools/balance.mjs'
function tick(g,s,l,hz=90){for(let i=0;i<Math.floor(s*hz);i++)g.tick(1/hz,l)}
function run(){let g=new Game();g.start();return g}
test('Room orientation is fixed on calibration. Forward motion is not lateral.',()=>{
 for(const a of [0,Math.PI/2,-Math.PI*.36,Math.PI]){
  let q={x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)},p={x:3,z:5}
  const cal=space(p,q)
  q.y=Math.sin(2)
  assert(Math.abs(cal.project(p).x)<1e-8)
  assert(Math.abs(cal.project({x:p.x+Math.sin(a),z:p.z+Math.cos(a)}).x)<1e-5)
  assert(Math.abs(cal.project({x:p.x+Math.cos(a),z:p.z-Math.sin(a)}).x-1)<1e-5)
 }
})
test('Steps need dwell time, retain the lane on noisy readings, and work on both sides',()=>{
 for(let w of [.28,.45,.6]){
  let a=new Lane(w)
  assert.equal(a.move(w*.96,1),0);assert.equal(a.move(w,.04),0);assert.equal(a.move(w,.04),1)
  assert.equal(a.move(.76*w,.2),1);assert.equal(a.move(.3*w,.2),0);assert.equal(a.move(-w,.2),-1)
 }
})
test('Opening crates pays exactly once. Changing lane keeps the remaining amount.',()=>{
 let g=run(),c=g.crates[0]
 tick(g,.5,-1);let v=c.hp;assert(v>0&&v<c.max)
 tick(g,.5,0);assert.equal(c.hp,v)
 tick(g,1,-1);assert.equal(g.team,3);assert.equal(c.hp,0)
 tick(g,1,-1);assert.equal(g.team,3);assert.equal(g.boxes,1)
})
test('Missed crates expire and bypassed enemies drain durability',()=>{
 let g=run(),c=g.crates[0];tick(g,10,1);assert(!c.hp&&!c.opened);assert(g.hp<100)
})
test('Armor absorbs hits first. Repairs can restore full durability.',()=>{
 let g=run();g.reward({kind:'shield'});g.damage(45);assert.equal(g.hp,95);assert.equal(g.armor,0)
 g.reward({kind:'heal'});assert.equal(g.hp,100);assert.equal(g.armor,30)
})
test('All supplies resolve, with caps and no loss of upgrades from a second pickup',()=>{
 let g=run();for(let k of Object.keys(upgrades))g.reward({kind:k})
 assert.equal(g.team,12);assert.equal(g.gun,6);assert.equal(g.tank,1);assert(g.frozen>0&&g.rapid>0)
 for(let i=0;i<5;i++)g.reward({kind:'tank'});assert.equal(g.tank,3)
 assert(g.score>0&&g.power>1)
})
test('Reinforcement speeds up supply unlock and weapons are mechanically distinct',()=>{
 let g=run(),base=g.rate
 g.reward({kind:'vulcan'});assert(g.rate>base)
 g.reward({kind:'pair'});assert(g.power>1)
 g.reward({kind:'rail'});g.shot();assert.equal(g.kills,2)
 g.reward({kind:'arc'});g.shot();assert(g.kills>=3)
})
test('The boss locks the lane before the strike. A sidestep avoids damage and earns burst fire.',()=>{
 const battle=()=>{let g=new Game();g.part=2;g.start();g.units=[g.boss];return g}
 let g=battle();tick(g,4,0);assert.equal(g.warning.lane,0);tick(g,2.6,-1)
 assert.equal(g.hp,100);assert.equal(g.dodges,1);assert(g.rapid>0)
 g=battle();tick(g,6.6,0);assert.equal(g.hp,62)
})
test('Two lane attack always leaves one safe step',()=>{
 for(let side of [-1,0,1]){
  let g=new Game(()=>{},1,2026,3);g.part=2;g.start();g.slams=1;g.strike=.01;g.units=[g.boss];g.tick(1/60,side)
  const w=g.warning;assert.notEqual(w.lane,w.other)
  const safe=-w.lane-w.other;assert(Math.abs(safe-side)===1)
  tick(g,3.5,safe);assert.equal(g.hp,100)
 }
})
test('The standard opening defeats stationary and combat-only policies but supports a full active run',()=>{
 for(const k of ['still','fight'])assert.equal(play(k).g.state,'lost')
 let g=play('mix').g;assert.equal(g.state,'break');assert.equal(g.part,2);assert(g.dodges>0&&g.moves>14&&g.boxes>5)
 const prev=g.score;g.start(2);assert.equal(g.level,1);assert.equal(g.tank,1);assert.equal(g.part,0);assert.equal(g.score,prev)
})
test('Distinct choices and safe entity counts past the first loop',()=>{
 for(let level=0;level<80;level++){
  const g=new Game(()=>{},level%3,2026,level)
  for(let part=0;part<3;part++){
   g.part=part
   for(let row=0;row<g.rows.length;row++){
    g.row=row;g.units=[];g.load()
    assert(g.units.length<54)
    assert.notEqual(g.crates[0].kind,g.crates[1].kind)
    assert.equal(new Set([...g.crates.map(c=>c.lane),g.threat]).size,3)
   }
  }
 }
})
test('Simulation advances at similar rates on 72 Hz and 90 Hz displays',()=>{
 let a=run(),b=run();tick(a,3,1,72);tick(b,3,1,90)
 assert.equal(a.gun,b.gun);assert.equal(a.boxes,b.boxes)
 assert(Math.abs(a.units[0].z-b.units[0].z)<.01)
})
test('An opening convoy has four real rewards. The tank descends, keeps its identity and pays once.',()=>{
 const g=run(),front=g.crates[0],back=front.reserve
 assert.deepEqual(g.crates.map(c=>[c.kind,c.reserve.kind]),[['pair','tank'],['vulcan','squad']])
 g.hit(front,front.hp);assert.equal(g.team,3)
 tick(g,.49,-1);assert.equal(g.crates[0],front);assert.equal(back.hp,back.max)
 tick(g,.4,-1);assert.equal(g.crates[0],back);assert(back.hp<back.max)
 assert.equal(back.kind,'tank');const n=back.hp
 tick(g,.4,0);assert.equal(back.hp,n)
 tick(g,3.45,-1);assert.equal(g.tank,1);assert.equal(g.boxes,2)
 g.hit(back,5);g.reward(back);assert.equal(g.tank,1)
})
test('The shared deadline can expire while the second item is in transit',()=>{
 const g=run(),c=g.crates[0];g.units=[];g.elapsed=g.duration-.26;g.hit(c,c.hp)
 tick(g,.55,-1);assert.equal(g.tank,0);assert.equal(g.boxes,1);assert.equal(g.row,1)
})
test('A shield holds off bullets while electricity and a sustained beam bypass it',()=>{
 for(const gun of [0,3,6]){
  const g=run();g.units=[];g.spawn(6,0,0,12,0,20,1);g.gun=gun
  const u=g.units[0];g.shot()
  if(!gun){assert.equal(u.hp,20);assert.equal(u.shield,3)}
  else{assert.equal(u.shield,4);assert(u.hp<20)}
  if(gun===6){const v=g.power;g.shot();assert(g.power>v);g.fire=1;tick(g,.1,1);assert.equal(g.heat,0)}
 }
})
test('Scatter hits targets down the lane while explosive rounds reach the next lane',()=>{
 for(const gun of [4,5]){
  const g=run();g.units=[];g.gun=gun
  for(const [lane,x] of [[0,1.6],[0,0],[1,-1.6]])g.spawn(0,lane,x,9,0,15,1)
  g.shot();assert(g.units[1].hp<15);assert.equal(g.units[2].hp<15,gun===5)
 }
})
test('Splitters release two small enemies, a living herald speeds up nearby threats',()=>{
 const g=run();g.units=[];g.spawn(7,0,0,9,2,5,1)
 g.hit(g.units[0],9);assert.equal(g.units.filter(u=>u.type===9).length,2)
 g.spawn(8,0,0,9,1,12,1);g.fire=2
 tick(g,.5,-1);assert(g.units[1].z> -8.58)
})
test('Overdrive speeds up opening but the squad cannot collect an entire convoy instantly',()=>{
 const g=run();g.team=12;g.gun=1;g.attack=2
 const rate=g.supplyPower*g.rate
 assert(rate<30);assert(g.power*g.rate>70)
 g.rapid=1;assert(g.supplyPower*g.rate>rate);assert(g.supplyPower*g.rate<44)
})
test('A fast opening refills both upper slots with distinct, obtainable rewards',()=>{
 const g=run()
 g.hit(g.crates[0],10);g.hit(g.crates[1],24)
 tick(g,.73,0)
 const a=g.crates[0],b=g.crates[1]
 assert.equal(a.kind,'tank');assert.equal(b.kind,'squad')
 assert(a.reserve&&b.reserve);assert.notEqual(a.reserve.kind,b.reserve.kind)
 const next=a.reserve
 g.hit(a,a.hp);tick(g,.72,0)
 assert.equal(g.crates[0],next);assert.equal(next.depth,2)
 g.hit(next,next.hp);assert.equal(g.boxes,4)
})
test('No fresh offer is advertised when there is too little time to obtain it',()=>{
 const g=run()
 g.elapsed=g.duration-1.48
 g.hit(g.crates[0],10);tick(g,.72,0)
 assert.equal(g.crates[0].kind,'tank');assert(!g.crates[0].reserve)
})
test('Two scheduled columns join a wave. Clearing early triggers at most two reserve squads.',()=>{
 let n=0
 const g=new Game(k=>{if(k==='column')n++});g.start();g.fire=20;g.frozen=15
 tick(g,8.16,0);assert.equal(n,2);assert.equal(g.reservesSent,0)
 let r=run()
 for(let i=0;i<760;i++){r.units=[];r.tick(1/90,0)}
 assert.equal(r.reservesSent,2);assert.equal(r.follow,2)
})
test('The supporting tank waits for the column to reach its field of fire',()=>{
 const g=run();g.units=[];g.tank=1;g.fire=10
 g.spawn(0,0,0,26,3,4,1);tick(g,.63,0);assert.equal(g.kills,0)
 tick(g,.58,0);assert.equal(g.kills,1)
})
test('Every scheduled and reserve column spawns targetable enemies on all difficulties',()=>{
 for(const mode of [0,1,2])for(const part of [0,1]){
  const g=new Game(()=>{},mode)
  g.start();g.part=part;g.row=g.rows.length-1;g.load()
  for(const extra of [false,false,true]){
   g.units=[];g.column(extra)
   assert(g.units.length>0)
   for(const u of g.units){
    assert(Number.isFinite(u.hp)&&u.hp>0,'invalid HP for reinforcement type '+u.type)
    assert.equal(u.max,u.hp)
   }
   if(extra)assert.equal(g.units.at(-1).type,6)
  }
 }
})
test('The last reserve shield bearer stays shootable after supply expiry and dies before sector clear',()=>{
 for(const hz of [72,90]){
  const events=[]
  const g=new Game((k,v)=>events.push([k,v?.id]))
  g.start();g.part=1;g.row=g.rows.length-1;g.load()
  // Both scheduled columns have fallen. Leave just enough time for a final reserve.
  g.units=[];g.follow=2;g.reservesSent=1;g.elapsed=g.duration-2.3
  tick(g,2.4,-1,hz)
  assert.equal(g.reservesSent,2)
  const tail=g.units.at(-1),count=g.units.length
  assert.equal(tail.type,6)
  assert(g.crates.every(c=>!c.hp&&!c.reserve))
  assert.equal(g.state,'run')
  tick(g,6,tail.lane,hz)
  for(const kind of ['shot','crack','kill'])assert(events.some(([k,id])=>k===kind&&id===tail.id),kind)
  assert.equal(g.kills,count)
  assert.equal(g.units.length,0)
  assert.equal(g.state,'break')
  assert.equal(events.filter(([k])=>k==='finish').length,1)
  assert(!events.some(([k])=>k==='damage'))
  assert.equal(events.at(-1)[0],'finish')
 }
})
test('Each of eight places loops, preserving four boss patterns and finite timings',()=>{
 const names=new Set()
 for(let level=0;level<16;level++){
  const g=new Game(()=>{},1,2026,level)
  g.start();g.units=[];g.part=2;g.row=0;g.load()
  assert.equal(g.place,level%8)
  assert.equal(g.family,level%4)
  names.add(g.title)
  assert.ok(g.theme>=0&&g.theme<=3)
  assert.equal(g.boss.scale,[5.7,6.05,6.45,7.05][level%4])
  g.armor=80;tick(g,3,0)
  assert(Number.isFinite(g.strike))
 }
 assert.equal(names.size,8)
})
test('A flying weapon carries its previous model and opening it twice gives no extra points',()=>{
 const events=[],g=new Game((k,a)=>{if(k==='reward')events.push(a)})
 g.start()
 const box=g.crates[1]
 box.hp=0;g.reward(box);g.reward(box)
 assert.equal(events.length,1)
 assert.equal(events[0].previous,0)
 assert.equal(g.gun,1);assert.equal(g.boxes,1)
})

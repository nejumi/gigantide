export const places=['レインボーブリッジ','渋谷スクランブル','東京駅丸の内','道頓堀・戎橋','湾岸大橋','ネオン首都高','白嶺ダム','火砕峡谷']
export const colors=['#ff9249','#4ce3ff','#59ffd3','#ffd36a','#c58aff']
export const weapons=['アサルト','バルカン','レールガン','電撃砲','散弾砲','炸裂砲','熱線砲']
export const perks=['火力 ＋15%','増援 ＋2人','戦車を配備']
export const themes=[0,1,0,1,0,1,2,3]
export const bosses=['海鳴の巨神','閃光の巨神','赤銅の巨神','狂宴の巨神','熔核の巨神','雷鳴の巨神','氷冠の巨神','灼熱の巨神']
export const foes=['感染者','疾走種','装甲種','破砕種','爆裂種','巨神','重盾種','分裂種','鼓舞種','幼体']
export const upgrades={
 pair:['増援 ＋2',1],squad:['増援 ＋4',1],double:['部隊 ×2',1],
 vulcan:['バルカン',3],rail:['レールガン',3],arc:['電撃砲',4],
 scatter:['散弾砲',0],rocket:['炸裂砲',0],beam:['熱線砲',1],
 tank:['戦車',3],heal:['修理 ＋35',2],freeze:['時間凍結',1],
 boost:['火力 ＋20%',4],emp:['空爆',0],rapid:['超連射',0],shield:['装甲 ＋40',2]
}
export const cap=(x,a,b)=>Math.max(a,Math.min(b,x))
export const W=4.55
export function random(seed){
 let n=seed>>>0
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
// Enter and exit at different thresholds, with a short dwell to absorb tracking noise.
export class Lane {
 constructor(width){this.width=width;this.reset()}
 reset(){this.value=0;this.next=0;this.age=0}
 move(x,dt){
  const s=Math.sign(x),d=Math.abs(x)
  const n=d>=this.width?s:(s===this.value && d>this.width*.62?s:0)
  if(n!==this.next){this.next=n;this.age=0}
  if((this.age+=dt)>=.065)this.value=n
  return this.value
 }
}
export function space(p,q){
 // Horizontal unit vectors at calibration, independent of subsequent head rotation.
 const yaw=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y))
 const c=Math.cos(yaw),s=Math.sin(yaw),x=p.x,z=p.z
 return {yaw,x,z,project(v){return {x:(v.x-x)*c-(v.z-z)*s,z:(v.x-x)*s+(v.z-z)*c}}}
}
export const gun={vulcan:1,rail:2,arc:3,scatter:4,rocket:5,beam:6}
const arsenal=Object.keys(gun)
const sideLoot={
 pair:['tank','rail','scatter'],squad:['rapid','beam','rocket'],double:['beam','tank','rapid'],
 vulcan:['squad','tank'],arc:['double','tank'],rail:['rapid','squad'],scatter:['freeze','squad'],rocket:['pair','rapid'],beam:['tank','double'],
 tank:['rapid','emp','boost'],heal:['squad','scatter'],shield:['boost','emp'],rapid:['tank','shield'],freeze:['scatter','rapid'],emp:['beam','squad'],boost:['rocket','double']
}
export const countGain=(kind,team)=>Math.min(12-team,kind==='pair'?2:kind==='squad'?4:kind==='double'?team:0)
export function rewardName(c,g){
 const gain=countGain(c.kind,g.team)
 if(c.kind==='double')return '部隊 ×2　+'+gain
 return gain?'増援 ＋'+gain:upgrades[c.kind][0]
}
export const reserveHeight=(z)=>1.6+(-z+5.8)*(-.006+2.37/(-z))

const baseRows=[
 [[0,'pair',10,'vulcan',24,12],[-1,'squad',38,'tank',54,17],[1,'rail',52,'double',54,21],[0,'heal',26,'boost',62,25]],
 [[1,'pair',27,'arc',45,19],[0,'double',78,'tank',76,22],[-1,'vulcan',62,'freeze',32,25],[1,'emp',40,'boost',70,25],[0,'squad',56,'shield',42,28]],
 [[0,'tank',78,'rapid',45,12],[0,'boost',80,'squad',65,14],[0,'heal',45,'freeze',44,16],[0,'rapid',46,'emp',58,16]]
]
const types=Object.keys(upgrades)
export class Game {
 constructor(emit=()=>{},mode=1,seed=2026,level=0){
  this.emit=emit;this.seed=seed;this.mode=mode;this.level=level;this.startLevel=level
  this.time=this.kills=this.score=this.moves=this.dodges=this.boxes=this.serial=this.maxChain=0
  this.state='ready';this.sector(-1)
 }
 sector(perk){
  this.place=this.level%places.length;this.theme=themes[this.place];this.family=this.level%4;this.coeff=(1+.029*Math.min(this.level,10))*[.81,1,1.135][this.mode]
  this.hp=100;this.armor=0;this.team=perk===1?3:1;this.tank=+(perk===2);this.gun=0;this.attack=perk===0?1.15:1
  this.part=0;this.units=[];this.crates=[];this.lane=0;this.threat=0;this.elapsed=0;this.row=0
  this.heat=0;this.streak=this.streakLeft=this.shell=this.frozen=this.rapid=this.fire=0
  this.stages=baseRows.map((rows,j)=>{
   const rand=random(this.seed+343*this.level+71*j)
   return rows.map(([l,a,ca,b,cb,n],i)=>{
    if(this.level>0){
     if(j<2)l=(l+1+this.level+i+Math.floor(rand()*2))%3-1
     if(!i&&!j){l=0;b=arsenal[this.level%arsenal.length]}
     else{
      if(rand()<.64)a=types[Math.floor(rand()*types.length)]
      if(rand()<.64)b=types[Math.floor(rand()*types.length)]
      if(a===b)b=b==='tank'?'boost':'tank'
      if(i===1&&j===0){l=this.level%2?1:-1;a='squad'}
      if(j===1&&i===0)b='tank'
      if(i===rows.length-1)a='heal'
      if(i===0&&j===2)a='rapid'
      const weight=k=>({heal:37,boost:54,emp:46,shield:41,freeze:36,pair:25,rapid:40,squad:39,tank:54}[k]||55)
      ca=weight(a);cb=weight(b)
     }
     if(rand()<.5){[a,b]=[b,a];[ca,cb]=[cb,ca]}
    }
    return {l,a,b,ca,cb,n}
   })
  })
 }
 get boss(){return this.units.find(u=>u.type===5&&u.hp>0)}
 get rate(){return [8,13,5,7,3.65,2.82,11][this.gun]*(this.rapid>0?1.85:1)}
 get power(){return (1+.225*(this.team-1))*this.attack*[1,1,2.05,1.65,3.2,4.05,1.01+this.heat*.53][this.gun]}
 get supplyPower(){return Math.min(this.power,(21+.76*(this.team-1))*(this.rapid>0?1.45:1)/this.rate)}
 get rows(){return this.stages[this.part]}
 get title(){return places[this.place]}
 start(perk=0){
  if(this.state==='break'){
   if(this.part===2){this.level++;this.sector(perk)}
   else this.part++
  }else if(this.state!=='ready')return
  this.state='run';this.row=0;this.warning=null;this.strike=0
  this.rapid=this.frozen=this.streak=this.streakLeft=0
  this.load()
 }
 load(){
  this.emptyFor=0;this.reservesSent=0;this.follow=0;this.elapsed=0;this.duration=[10.5,9.4,8.7][this.mode]
  const {l,a,b,ca,cb,n}=this.rows[this.row], lanes=[-1,0,1].filter(k=>k!==l)
  this.threat=l;this.rng=random(this.seed+this.level*9409+this.part*173+this.row*31)
  let firstKind
  this.crates=lanes.map((lane,i)=>{
   let kind=i?b:a
   if((['pair','squad','double'].includes(kind)&&this.team===12)||(this.tank===3&&kind==='tank'))kind=i?'rapid':'boost'
   if(gun[kind]===this.gun)kind='boost'
   if(i&&kind===firstKind)kind=kind==='boost'?'emp':'boost'
   if(i===0)firstKind=kind
   // Later convoys carry reinforced cases. The squad's earlier choices pay off here.
   const fort=this.part===1?(i===this.row%2?1.34:1.07):this.part===2?1.07:1
   const max=Math.ceil((i?cb:ca)*[.85,1,1.1][this.mode]*fort)
   const menu=sideLoot[kind],pick=(this.level+this.row+this.part+i)%menu.length
   let rear=menu[pick]
   if(this.level===0&&!this.row&&!this.part)rear=i?'squad':'tank'
   if(this.part===2)rear=i?'shield':'boost'
   let cost=Math.round((this.part===0?(this.row===0?36:56):this.part===1?81:56)*[.83,1,1.12][this.mode])
   const x=lane*W,z=-12.55
   const reserve={kind:rear,lane,max:cost,hp:cost,x,y:1,z:z-5.8,hit:0,depth:1}
   return {kind,lane,max,hp:max,x,y:.92,z,hit:0,reserve,depth:0}
  })
  this.refreshCargo()
  const boss=this.part===2
  if(boss&&!this.row){
   this.spawn(5,0,0,31,0,Math.round((1100+Math.min(this.level,6)*18)*this.coeff),[5.7,6.05,6.45,7.05][this.family])
   this.strike=3.28;this.slams=0;this.emit('roar')
  }
  const count=Math.round(n*(this.mode===0?.91:1))
  for(let i=0;i<count;i++){
   let type=0
   const k=this.rng(),advanced=this.part*2+this.row+(this.row>1&&this.level>=4?1:0)
   if(advanced>=1&&k<.17)type=1
   if(advanced>=2&&k>.8)type=2
   if(advanced>=2&&i===Math.floor(count*.36))type=4
   if(!boss&&advanced>=3&&i===count-3)type=3
   if(advanced>=2&&i===4)type=6
   if(advanced>=2&&i===count-5)type=7
   if(advanced>=3&&i===Math.floor(count*.51))type=8
   const x=(i%4-1.5)*.93+this.rng()*.23-.11
   const d=(this.row===0&&!this.part?17:18)+Math.floor(i/4)*1.68+this.rng()*1.42+(boss?6:0)
   const speed=(d-3.1)/(this.duration*((this.part===1?.47:.67)+.42*i/count+.045*this.rng()))*[1,1.29,.98,.94,1,1,.83,.97,.92][type]
   const base=[2.3,2.1,5.1,16,2.8,0,5.5,3.1,5.6][type]*(1+this.part*.49+this.row*.16)
   this.spawn(type,l,x,d,speed,base*this.coeff,[.96,.86,1.12,1.66,1.03,1,1.21,1.12,1.23][type]*(.95+.1*this.rng()))
  }
  // Intercept the flanking unit before accessing its supply.
  if(this.part===1&&this.row>0){
   let side=lanes[this.row%2]
   for(let j=0;j<3+this.mode;j++)this.spawn(j===0?1:2,side,(j%3-1)*.87,11.85+Math.floor(j/3)*1.38,1.43+.04*j,6*this.coeff,1)
  }
  this.emit('row',l)
 }
 replenish(c,i){
  // Once the carrier has descended, a fresh delivery can be seen in its place.
  // Keep one deadline for the whole lane. Skip a delivery that cannot fit.
  const depth=c.depth+1,remaining=this.duration-this.elapsed-.64
  const budget=Math.floor(remaining*this.supplyPower*this.rate-c.hp)
  if(budget<14||remaining<1.05)return
  const pool=['rapid','shield','emp','freeze','boost','heal','rocket','pair','tank','beam','scatter']
  const start=(this.level*7+this.row*5+this.part*2+depth*3+i+2)%pool.length
  let kind
  for(let k=0;k<pool.length;k++){
   const pick=pool[(start+k)%pool.length]
   if(pick===c.kind||pick===c.previous||gun[pick]===this.gun||pick===this.crates[1-i]?.reserve?.kind)continue
   if(this.part===0&&this.row===1&&['tank','emp'].includes(pick))continue
   if(pick==='pair'&&this.team===12||pick==='tank'&&this.tank===3||pick==='shield'&&this.armor>=80)continue
   kind=pick;break
  }
  const max=Math.min(budget,Math.round((31+this.part*12+(depth-2)*14)*[.83,1,1.1][this.mode]))
  c.reserve={kind,lane:c.lane,x:c.x,y:1,z:c.z-5.8,hp:max,max,hit:0,depth,arrived:this.time}
  this.emit('resupply',c.reserve)
 }
 column(extra=false){
  const late=extra||this.follow++>0
  // Reinforcements always come from beyond the front group. Let the surviving
  // tail cross into the next supply wave. The break between sectors waits for it.
  if(this.part===2||this.units.length>=49)return
  const count=(late?3:2)+this.part+(this.mode===2?1:0)
  const d0=late?29:26
  for(let i=0;i<count;i++){
   const type=extra&&i===count-1?6:late&&i===count-1&&this.part?2:i===1&&this.row>0?1:0
   const offset=(i-(count-1)*.5)*.782
   const d=d0+this.rng()*1.6+(extra?2.37:1.18)*i
   const speed=(d-3.1)/(this.duration*((late?.79:.74)+i*.042))*(type===1?1.14:1)
   // Column types are sparse. The last reserve carries a shield (type 6).
   this.spawn(type,this.threat,offset,d,speed,{0:2.2,1:2.1,2:4.6,6:5.5}[type]*this.coeff*(1+this.part*.31),type===1?.89:1)
  }
  this.emit('column',count)
 }
 refreshCargo(){
  for(const c of this.crates)for(const b of [c,c.reserve]){
   if(!b?.hp)continue
   const k=b.kind
   if((['pair','squad','double'].includes(k)&&this.team===12)||(k==='tank'&&this.tank===3)||gun[k]===this.gun)
    b.kind=b.depth?'rapid':'boost'
   if(b!==c&&b.kind===c.kind)b.kind='emp'
  }
 }
 spawn(type,lane,offset,d,speed,hp,scale){
  this.units.push({shield:type===6?4*this.coeff:0,id:++this.serial,type,lane,scale,speed,phase:this.rng(),offset,x:lane*W+offset,z:-d,y:scale*(type===5?1.34:1.4),hp,max:hp,hit:0,death:0,step:this.rng(),age:0})
 }
 damage(dmg){
  const a=Math.min(dmg,this.armor);this.armor-=a;this.hp=Math.max(0,this.hp-dmg+a)
  this.streak=0;this.emit('damage',dmg)
  if(this.hp===0){this.state='lost';this.emit('lost')}
 }
 reward(c){
  if(c.opened!=null)return
  c.opened=this.time;c.gain=countGain(c.kind,this.team);this.boxes++;this.score+=150;let k=c.kind
  if(k==='pair'||k==='squad'||k==='double')this.team=Math.min(12,k==='double'?this.team*2:this.team+(k==='pair'?2:4))
  if(k in gun){c.previous=this.gun;this.gun=gun[k];this.heat=0}
  if(k==='boost')this.attack+=.2
  if(k==='tank')this.tank=Math.min(3,this.tank+1)
  if(k==='heal'){this.armor=Math.min(80,this.armor+Math.max(0,this.hp+35-100));this.hp=Math.min(100,this.hp+35)}
  if(k==='shield')this.armor=Math.min(80,this.armor+40)
  if(k==='rapid')this.rapid=8
  if(k==='freeze')this.frozen=4.5
  if(k==='emp')for(const u of this.units)this.hit(u,u.type===5?65:15)
  this.refreshCargo();this.emit('reward',c)
 }
 hit(u,d,direct=false,bypass=false){
  if(!u||u.hp<=0)return
  if(u.shield>0&&!bypass){
   u.hit=.105;let amount=Math.min(d,u.shield)
   u.shield-=amount;d-=amount
   if(!u.shield)this.emit('crack',u)
   if(!d)return
  }
  if(u.type===5){
   if(direct)d=Math.min(63/this.rate*(this.rapid?1.48:1),d)*Math.min(1,.39+u.age*.04)
   else d*=.65
  }
  u.hit=.105;u.hp=Math.max(0,u.hp-d)
  if(u.hp)return
  if(u.kind){this.reward(u);return}
  this.kills++;this.streak++;this.streakLeft=1.7;this.maxChain=Math.max(this.streak,this.maxChain)
  this.score+=(u.type===5?3000:u.type===3?400:50)+Math.min(this.streak,20)*5
  this.emit('kill',u)
  if(u.type===7&&(this.part!==2||this.boss)&&this.units.length<60){
   const d=Math.max(7.9,-u.z+.85)
   for(const side of [-1,1])this.spawn(9,u.lane,cap(u.offset+side*.42,-1.68,1.68),d,u.speed*1.15,1.95*this.coeff,.63)
  }
  if(u.type===4)for(const v of this.units)if(Math.abs(u.z-v.z)<5.2)this.hit(v,7)
  if(u.type===5){this.warning=null;this.emit('fall',u)}
 }
 nearest(lane,skip=null){
  let t=null
  for(const u of this.units)if(u.hp>0&&u!==skip&&(lane===null||u.lane===lane)&&(!t||t.z<u.z))t=u
  return t
 }
 shot(){
  let t=this.nearest(this.lane)||this.crates.find(u=>u.lane===this.lane&&u.hp>0)
  if(!t){this.heat=0;return}
  if(this.gun===6)this.heat=Math.min(1,this.heat+1/this.rate)
  this.emit('shot',t)
  this.hit(t,t.kind?this.supplyPower:this.power,true,this.gun===6||this.gun===3)
  if(t.kind)return
  if(this.gun===2||this.gun===3){
   const v=this.nearest(this.gun===3?null:this.lane,t)
   if(v){this.hit(v,this.power*(this.gun===2?.85:.58),false,this.gun===3);this.emit('chain',{a:t,b:v})}
  }else if(this.gun===4||this.gun===5){
   let limit=this.gun===4?4:9
   for(const v of this.units){
    if(v===t||!v.hp)continue
    const range=this.gun===4?(v.lane===t.lane&&Math.abs(v.z-t.z)<4.6):Math.hypot(v.z-t.z,v.x-t.x)<3.13
    if(!range)continue
    if(this.gun===4)this.emit('pellet',v)
    this.hit(v,this.power*(this.gun===4?.49:.67))
    if(!--limit)break
   }
  }
 }
 tick(dt,lane){
  if(this.state!=='run')return
  if(lane!==this.lane){this.moves++;this.heat=0;this.lane=lane;this.emit('move',lane)}
  this.time+=dt;this.elapsed+=dt
  for(const k of ['frozen','rapid','shell','streakLeft'])this[k]=Math.max(0,this[k]-dt)
  if(!this.streakLeft)this.streak=0
  const herald=this.units.find(v=>v.type===8&&v.hp>0)
  if(this.part<2&&this.follow<2&&this.elapsed>=this.duration*(this.follow?.802:.385))this.column()
  let living=0
  for(const u of this.units){
   u.age+=dt;u.hit=Math.max(0,u.hit-dt)
   if(u.hp<=0){u.death+=dt;continue}
   living++
   let delta=this.frozen?0:dt
   let giant=u.type===5
   if(giant){
    u.speed=u.z< -9.8?1.65:0
    this.strike-=dt
    if(!this.warning&&this.strike<=0){
     const twin=(this.family===3||this.family===1)&&(this.slams%2===1)
     const other=this.lane!==0?-this.lane:(this.slams%4===1?-1:1)
     this.warning={lane:this.lane,other:twin?other:9,left:[3.2,2.65,2.35][this.mode]+(twin?.65:0)};this.emit('warn')
    }
    if(this.warning&&(this.warning.left-=dt)<=0){
     this.slams++;if(this.lane===this.warning.lane||this.lane===this.warning.other)this.damage(38)
     else {this.dodges++;this.score+=350;this.rapid=Math.max(2.2,this.rapid);this.emit('dodge')}
     if(this.warning.other!==9)this.emit('slam',this.warning.other);this.emit('slam',this.warning.lane);this.warning=null;this.strike=[5.2,4,4.6,3.4][this.family]
    }
   }
   if(herald&&!giant&&u!==herald&&Math.abs(u.z-herald.z)<3.8)delta*=1.18
   u.z+=u.speed*delta
   u.step+=delta*u.speed/u.scale/(u.type===1?3.13:giant?1.45:2.46)
   u.x=(u.lane*W+u.offset)*(u.lane?cap(-u.z/8.6,.49,1):1)+Math.sin(u.age*2.1+u.phase*41)*(giant?.24:.155)
   if(u.z>=-3.1){
    u.hp=0;u.death=2;this.damage([9,11,17,29,13,0,18,13,16,6][u.type])
   }
   if(this.state==='lost')return
  }
  if(this.part<2&&this.reservesSent<2){
   this.emptyFor=living?0:this.emptyFor+dt
   const next=this.follow===0?.385:this.follow===1?.802:1
   if(this.emptyFor>=.89&&next*this.duration-this.elapsed>1.14){
    this.reservesSent++;this.emptyFor=0;this.column(true)
   }
  }
  this.units=this.units.filter(u=>u.death<(u.type===5?1.55:.48))
  for(let i=0;i<this.crates.length;i++){
   const c=this.crates[i]
   c.z=-12.55+3.82*cap(this.elapsed/this.duration,0,1);c.hit=Math.max(0,c.hit-dt)
   if(this.elapsed>=this.duration){
    c.reserve=null
    if(c.hp>0){c.hp=0;this.emit('miss',c)}
   }else if(c.reserve&&this.time-c.opened>=.64){
    const next=c.reserve
    next.z=c.z;next.previous=c.kind;this.crates[i]=next
    this.replenish(next,i);this.refreshCargo()
   }
  }
  this.fire-=dt
  if(this.fire<=0){this.fire+=1/this.rate;this.shot()}
  if(this.tank&&this.shell<=0){
   const t=this.nearest(null)
   if(t&&(t.z>=-23||t.type===5)){
    this.shell=2.85-this.tank*.35;this.emit('shell',t)
    for(const v of this.units)if(Math.hypot(v.z-t.z,v.x-t.x)<3.75)this.hit(v,(6+3*this.tank)*(v.type===5?2.5:1))
   }
  }
  if(this.part===2){
   if(!this.boss){
    for(const u of this.units)if(u.hp>0)this.hit(u,1e4)
    if(!this.units.length)this.finish()
    return
   }
   if(this.row===this.rows.length-1&&this.elapsed>=this.duration+5){this.damage(200);return}
  }
  if(this.elapsed>=this.duration||(!living&&this.follow>=2&&this.crates.every(c=>!c.hp&&!c.reserve)&&this.elapsed>=4)){
   if(this.row<this.rows.length-1){this.row++;this.load()}
   else if(!living&&!this.units.length)this.finish()
  }
 }
 finish(){
  this.state='break';this.crates=[];this.score+=10*this.hp;this.warning=null
  if(this.part<2)this.hp=Math.min(100,this.hp+15)
  this.emit('finish')
 }
}

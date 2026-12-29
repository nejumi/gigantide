import {play} from './balance.mjs'
const deep=process.argv.includes('--deep')
console.log('difficulty strategy   testRuns  part1  part2  boss    first4   middle4   last4   distance_m   time_s    front   rear   restHp    successfulDodges')
for(const d of [0,1,2]){
 for(const s of ['still','fight','early','mix','greedy','rush']){
  let n=[0,0,0],time=0,boxes=0,hp=0,dodges=0,range=0,rear=0,sets=[0,0,0]
  const total=deep?108:36
  for(let i=0;i<total;i++){
   let j=Math.floor(i/12)%3,r=Math.floor(i/36)
   const {g,out,length,back}=play(s,d,i%12,[2026,181,751][r],[.25,.45,.7][j],[.88,.62,1][r])
   for(let j=0;j<3;j++)if(out[j]?.startsWith('break'))n[j]++
   if(out[2]?.startsWith('break'))sets[Math.floor((i%12)/4)]++
   time+=g.time;boxes+=g.boxes;hp+=g.hp;dodges+=g.dodges;range+=length;rear+=back
  }
  console.log(d,s,total,...n,...sets,...[range,time,boxes-rear,rear,hp,dodges].map(v=>(v/total).toFixed(1)))
 }
}

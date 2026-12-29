import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1050,height:640}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))})
 await p.addInitScript({content:readFileSync('node_modules/iwer/build/iwer.min.js','utf8')+';window.q=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});q.installRuntime({forceInstall:true});q.position.y=1.61;q.position.x=.8;q.position.z=-.4'})
 await p.goto(pathToFileURL('.work/qa.html').href)
 await p.waitForSelector('#vr:enabled',{timeout:20000})
 await p.click('#vr')
 const wait=(fn,n)=>p.waitForFunction(fn,n,{timeout:12000})
 await wait(()=>lab.ui.state==='ready'&&lab.position.y>1.55)
 await p.waitForTimeout(910)
 await p.evaluate(()=>q.controllers.right.updateButtonValue('a-button',1))
 await wait(()=>lab.ui.state==='train')
 await p.evaluate(()=>q.controllers.right.updateButtonValue('a-button',0))
 for(const [i,x] of [-.52,0,.52,0].entries()){
  await p.evaluate(x=>q.position.x=.8+x,x)
  await wait(i=>lab.ui.phase===i,i+1)
 }
 await wait(()=>lab.ui.state==='run')
 async function sample(label,offset,yaw,stick){
  const t=await p.evaluate(([x,yaw,stick])=>{
   q.position.x=.8+x
   q.quaternion.set(0,Math.sin(yaw/2),0,Math.cos(yaw/2))
   q.controllers.right.updateAxes('thumbstick',stick,0)
   q.controllers.left.updateAxes('thumbstick',stick,0)
   q.controllers.right.updateButtonValue('a-button',Math.abs(stick))
   return lab.game.time
  },[offset,yaw,stick])
  await wait(t=>lab.game.time>=t+.5,t)
  const v=await p.evaluate(()=>[lab.lane.value,...lab.game.crates.map(c=>c.hp)])
  console.log(label, v.join(' / '));return v
 }
 console.log('movement -> active lane / left count / right count')
 assert.deepEqual(await sample('turn left 60 degrees, both sticks left + A',0,Math.PI/3,-1),[0,10,24])
 assert.deepEqual(await sample('turn right 60 degrees, both sticks right + A',0,-Math.PI/3,1),[0,10,24])
 assert.deepEqual(await sample('44cm right',.44,0,0),[0,10,24])
 const left=await sample('50cm left, looking right',-.50,-.8,0)
 assert(left[0]===-1&&left[1]<10&&left[2]===24)
 const mid=await sample('back at centre, looking left',0,.8,0)
 assert(mid[0]===0&&mid[2]===24)
 const right=await sample('50cm right, looking left',.50,.8,0)
 assert(right[0]===1&&right[1]===mid[1]&&right[2]<24)
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await b.close()}

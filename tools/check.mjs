import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
let errors=[]
try{
 for(let vr of [false,true]){
  const p=await b.newPage({viewport:{width:1200,height:720}})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(vr)await p.addInitScript({content:readFileSync('node_modules/iwer/build/iwer.min.js','utf8')+';window.q=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});q.installRuntime({forceInstall:true});q.position.y=1.57;q.position.x=.8;q.position.z=-.4'})
  await p.goto(pathToFileURL('.work/qa.html').href)
  await p.waitForSelector('#pc:enabled',{timeout:25000})
  const wait=(fn,n)=>p.waitForFunction(fn,n,{timeout:13000})
  const state=s=>wait(s=>lab.ui.state===s,s)
  const move=async(x,n)=>{await p.evaluate(x=>q.position.x=x,x+.8);await wait(n=>lab.lane.value===n,n)}
  const key=async (side,name)=>{await p.evaluate(([s,k])=>q.controllers[s].updateButtonValue(k+'-button',1),[side,name]);await p.waitForTimeout(300);await p.evaluate(([s,k])=>q.controllers[s].updateButtonValue(k+'-button',0),[side,name]);await p.waitForTimeout(330)}
  const shot=name=>p.screenshot({path:'.work/'+name+'.jpg',quality:92})
  if(vr){
   await p.click('#vr');await state('ready');await p.waitForTimeout(800);await shot('vr');await key('right','a');await state('train')
   await p.evaluate(()=>q.quaternion.set(0,.4,0,Math.sqrt(.84)))
   await p.keyboard.down('KeyA');await p.waitForTimeout(650)
   assert.equal(await p.evaluate(()=>lab.lane.value),0)
   await p.evaluate(()=>q.quaternion.set(0,0,0,1));await p.keyboard.up('KeyA')
   for(let [i,v] of [-1,0,1,0].entries()){
    await move(.52*v,v);await wait(i=>lab.ui.phase===i,i+1)
   }
   await state('run');await shot('vrStart');await move(-.54,-1)
   await wait(()=>lab.game.team===3);await shot('vrLeft')
   await key('right','b');await state('pause');await shot('vrPause')
   const t=await p.evaluate(()=>lab.game.time);await p.waitForTimeout(660);assert.equal(t,await p.evaluate(()=>lab.game.time))
   await key('left','x');assert(Math.abs(await p.evaluate(()=>lab.position.x))<.001)
   await key('right','b');await state('run')
   await p.evaluate(()=>q.position.z+=.72);await state('pause')
   await p.evaluate(()=>q.controllers.left.updateButtonValue('y-button',1));await state('home')
   console.log('XR yaw, ignored keyboard, four steps, reinforcement, pause, recalibrate, resume, departure and exit OK')
  }else{
   await p.click('#opts');await shot('settings');await p.click('#close')
   await p.click('#pc');await state('run');await p.keyboard.down('KeyA');await wait(()=>lab.game.team===3)
   await p.keyboard.up('KeyA');await wait(()=>lab.lane.value===0)
   await p.keyboard.press('KeyP');await state('pause');await p.waitForTimeout(450);await p.click('#again');await state('run')
   await p.evaluate(()=>{lab.game.damage(100)});await state('lost');await p.waitForTimeout(400);await shot('lost');await p.keyboard.press('Space');await state('run')
   await p.evaluate(()=>{lab.game.part=2;lab.game.finish()});await state('break');await p.keyboard.down('KeyD');await wait(()=>lab.ui.choice===2)
   await p.waitForTimeout(320);await shot('choice');await p.keyboard.press('Space');await state('run');assert.equal(await p.evaluate(()=>lab.game.tank),1)
   await p.keyboard.up('KeyD');await p.keyboard.press('Escape');await state('home')
   console.log('PC input, reward, pause, retry and next-sector perk OK')
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}

import * as T from 'three'
import {Game,Lane,space,cap,places} from './game.js'
import {figures} from './figures.js'
import {makeCast} from './cast.js'
import {world} from './world.js'
import {gear} from './gear.js'
import {headsUp} from './hud.js'
import {effects} from './fx.js'
import {makeAudio} from './audio.js'
const $=s=>document.querySelector(s),stored=k=>{try{return localStorage.getItem('bl1.'+k)}catch{}},save=(k,v)=>{try{localStorage.setItem('bl1.'+k,v)}catch{}}
const settings={mode:1,width:1,level:0,quality:0,volume:48,music:56,haptics:75}
const options={mode:['軽め','標準','激戦'],width:['28 cm','45 cm','60 cm'],level:places,quality:['自動','軽量優先']}
for(let k of Object.keys(settings)){
 const n=Number(stored(k)??NaN);if(Number.isInteger(n)&&n>=0&&n<(options[k]?.length||101))settings[k]=n
}
function settingsUI(){
 for(const [key,arr] of Object.entries(options)){
  const el=$('#'+key)
  el.replaceChildren(...arr.map((t,i)=>{
   const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',settings[key]===i)
   b.onclick=()=>{settings[key]=i;save(key,i);settingsUI()};return b
  }))
 }
 $('#summary').textContent=['mode','width','level'].map(k=>options[k][settings[k]]).join('　')
 $('#record b').textContent=String(record()).padStart(6,'0')
 for(const k of ['volume','music','haptics']){$('#'+k).value=settings[k];$('#'+k+'Out').textContent=settings[k]+'%'}
}
function record(){return Number(stored('best'+settings.mode))||0}
settingsUI()
for(const k of ['volume','music','haptics'])$('#'+k).oninput=e=>{
 settings[k]=Number(e.target.value);save(k,settings[k]);$('#'+k+'Out').textContent=settings[k]+'%'
 audio.volume(settings.volume/100);audio.music(settings.music/100)
}
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>{
 $('#heading').textContent=b.dataset.open==='settings'?'出撃設定':b.textContent
 for(const v of document.querySelectorAll('dialog section'))v.hidden=v.id!==b.dataset.open
 $('#sheet').showModal()
}
$('#close').onclick=()=>$('#sheet').close()
const files=name=>{const s=atob(BL_DATA[name]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer}
let renderer,scene,cam,rig,env,kit,cast,fx,hud,game,lane,vrSession,ref,origin
const audio=makeAudio(files),position=new T.Vector3(),keys=new Set(),buttons={},metrics=[]
const ui={state:'home',vr:false,width:.45,height:1.61,phase:0,low:false,best:0,choice:1,reason:''}
let age=0,last=0,hold=0,exitHold=0,activity=false,pcX=0,frames=0,badFrames=0,frozen=false,lookX=0,lookY=0,drag=null
const poseAt=(p,q)=>{origin=space(p,q);rig.rotation.y=-origin.yaw
 const v=origin.project({x:0,z:0});rig.position.set(v.x,0,v.z)
 rig.updateMatrixWorld(true);ui.height=p.y;lane.reset();pcX=0;position.set(0,p.y,0)
}
function show(state){
 ui.state=state;age=hold=0
 if(!ui.vr&&state!=='run')lookX=lookY=0
 $('#menu').hidden=state!=='home'
 $('#pause').hidden=ui.vr||state!=='run'
 $('#play').hidden=ui.vr||!['pause','lost','break'].includes(state)
 $('#again').textContent=state==='pause'?'再開':state==='lost'?'再挑戦':'続ける'
 if(state==='break'||state==='lost'){
  ui.best=Math.max(record(),game.score);save('best'+settings.mode,ui.best)
 }
 if(state==='break'||state==='lost')audio.pause(true,1050)
 else if(state==='home'||state==='pause')audio.pause(true)
 else audio.pause(false)
}
function buzz(power,ms){
 if(vrSession&&settings.haptics)for(const x of vrSession.inputSources)x.gamepad?.hapticActuators?.[0]?.pulse?.(power*settings.haptics/75,ms)?.catch?.(()=>{})
}
function reset(){
 game=new Game((k,a)=>fx.handle(game,k,a),settings.mode,2026,settings.level)
 ui.width=[.28,.45,.60][settings.width];ui.low=settings.quality===1;ui.phase=0;ui.reason=''
 lane=new Lane(ui.width);env.stage(game.place);fx.clear();keys.clear();pcX=0;position.set(0,ui.height,0);frames=badFrames=0
}
function begin(){
 game.start(ui.choice);env.stage(game.place);fx.clear();show('run')
 hud.inform(game,game.part===2?'巨神襲来　赤い列を回避':game.part===0?'箱を 0 にして増援を確保':'赤い目の群れを迎撃','#9ff0fe',2.05)
}
function confirm(){
 if(age<.28)return
 if(ui.state==='ready'&&activity){
  poseAt(activity.position,activity.orientation);show('train');buzz(.3,75)
 }else if(ui.state==='pause'){
  if(ui.vr&&(Math.abs(position.x)>ui.width+.27||Math.abs(position.z)>.57)){ui.reason='中央へ戻り、正面を向いて X';return}
  show('run')
 }else if(ui.state==='lost'){reset();if(ui.vr)show('ready');else begin()}
 else if(ui.state==='break'){begin()}
}
function pause(reason=''){
 if(ui.state==='run'){ui.reason=reason;keys.clear();show('pause')}
}
function home(){
 if(vrSession){vrSession.end().catch(()=>{});return}
 ui.vr=false;origin=activity=undefined;rig.position.set(0,0,0);rig.rotation.set(0,0,0);cam.quaternion.identity();ui.height=1.61;lookX=lookY=0;drag=null
 keys.clear();show('home');settingsUI();size()
}
function size(){
 if(renderer.xr.isPresenting)return
 cam.aspect=innerWidth/innerHeight;cam.fov=Math.max(60,2*Math.atan(.816/cam.aspect)*180/Math.PI)
 ui.halfView=3.87*cam.aspect*Math.tan(cam.fov*Math.PI/360);cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight,false)
}
function beginPC(){
 if(ui.state!=='home')return
 audio.init().catch(()=>{});reset();begin()
}
function stopVR(){
 const summary=metrics.slice(0).sort((a,b)=>a-b)
 vrSession=null;ref=null;home()
 if(summary.length>100)$('#tip').textContent='直前のVR　平均 '+Math.round(1000*summary.length/summary.reduce((a,b)=>a+b,0))+' fps　遅い側5%の境目 '+summary[Math.floor(summary.length*.95)].toFixed(1)+' ms'
}
async function enterVR(){
 if(!navigator.xr?.requestSession){$('#tip').textContent='VRで遊ぶには、HTTPSで配信したゲームをQuestのブラウザーで開いてください。';return}
 try{
  const req=navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})
  audio.init().catch(()=>{})
  const session=vrSession=await req
  ui.vr=true;exitHold=0;metrics.length=0;for(const k in buttons)delete buttons[k]
  reset();show('ready')
  renderer.xr.setFramebufferScaleFactor(settings.quality?.75:.93)
  await renderer.xr.setSession(session);renderer.xr.setFoveation(settings.quality?.9:.56)
  ref=renderer.xr.getReferenceSpace()
  session.addEventListener('end',stopVR,{once:true})
  session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible')pause('中央と正面を確認してから再開')})
  ref.addEventListener?.('reset',()=>{pause('中央に戻り X で位置を再設定');origin=null})
  if(session.supportedFrameRates?.includes(72)&&session.updateTargetFrameRate)session.updateTargetFrameRate(72).catch(()=>{})
 }catch(e){
  if(vrSession)await vrSession.end().catch(()=>{})
  vrSession=null;home();$('#tip').textContent='VRを開始できません。Questのブラウザーで床と境界、VRの許可を確認してください。'
 }
}
function inputs(dt,frame){
 if(ui.vr){
  if(!frame||!ref)return false
  const pose=frame.getViewerPose(ref)
  if(!pose||vrSession.visibilityState!=='visible'){
   pause('トラッキングと周囲を確認してください');return false
  }
  activity=pose.transform;const p=activity.position
  if(!origin)poseAt(p,activity.orientation)
  const v=origin.project(p);position.set(v.x,p.y,v.z)
  if(Math.abs(v.x)>ui.width+.32||Math.abs(v.z)>.65)pause('中央から離れました。ゆっくり中央へ')
  let input={a:false,b:false,x:false,y:false}
  for(const s of vrSession.inputSources){
   if(!s.gamepad)continue
   const b=s.gamepad.buttons,right=s.handedness==='right'
   input.a||=!!(b[0]?.pressed||right&&b[4]?.pressed)
   if(right)input.b=!!b[5]?.pressed
   else{input.x=!!b[4]?.pressed;input.y=!!b[5]?.pressed}
  }
  if(input.a&&!buttons.a)confirm()
  if(input.b&&!buttons.b)ui.state==='pause'?confirm():pause()
  if(input.x&&!buttons.x&&['pause','ready','train'].includes(ui.state)){
   poseAt(p,activity.orientation);ui.reason='中央を設定しました';ui.phase=0;buzz(.3,77)
  }
  exitHold=input.y?exitHold+dt:0
  if(exitHold>1.15){exitHold=0;home();return false}
  Object.assign(buttons,input)
 }else{
  const s=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'))
  pcX+=(s*(ui.width+.055)-pcX)*(1-Math.exp(-dt*14))
  position.set(pcX,ui.height,0)
  cam.position.copy(position);cam.rotation.set(-.014+lookY,lookX,0,'YXZ')
 }
 const value=lane.move(position.x,dt)
 ui.choice=value+1
 if(ui.state==='train'){
  game.lane=value
  if(value===[-1,0,1,0][ui.phase]&&Math.abs(position.z)<.5&&Math.abs(position.x)<ui.width+.28)hold+=dt
  else hold=0
  if(hold>.33){hold=0;buzz(.28,80);audio.effect('move');ui.phase++;if(ui.phase===4)begin()}
 }
 return true
}
function loop(t,frame){
 let ms=t-last;last=t
 if(ui.state==='home'||frozen)return
 const dt=cap(ms*.001,0,.084)
 age+=dt
 if(!inputs(dt,frame))return
 if(ui.state==='run'){
  if(ui.vr&&age>1.8&&ms>0&&ms<250){
   metrics.push(ms);if(metrics.length>4800)metrics.splice(0,1200)
   frames++;if(ms>17.8)badFrames++
   if(frames===100){
    if(badFrames>14&&!ui.low){ui.low=true;renderer.xr.setFoveation(.88)}
    frames=badFrames=0
   }
  }
  for(let d=dt;d>1e-6;d-=1/90)game.tick(Math.min(d,1/90),lane.value)
  if(game.state!=='run')show(game.state)
 }
 draw(dt)
}
function draw(dt){
 const flash=fx.update(ui.state==='run'?dt:0,game,ui.low,position)
 env.update(game,flash,ui.low);kit.update(game,position,dt,flash);cast(game,ui.low);hud.update(game,position,ui);renderer.render(scene,cam)
}
function key(e,down){
 if(ui.vr||ui.state==='home')return
 if(['Space','ArrowRight','ArrowLeft','KeyA','KeyD'].includes(e.code))e.preventDefault()
 if(!down){keys.delete(e.code);return}
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='Space'||e.code==='Enter')confirm()
 if(e.code==='KeyP')ui.state==='pause'?confirm():pause()
 if(e.code==='Escape')home()
 if(e.code==='KeyC')lookX=lookY=0
}
async function boot(){
 scene=new T.Scene();rig=new T.Group();cam=new T.PerspectiveCamera(60,1,.045,560);rig.add(cam);scene.add(rig)
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor')
 document.body.append(renderer.domElement);size()
 const tex={cities:JSON.parse(new TextDecoder().decode(files('cities.json')))}
 await Promise.all(['diff','nor_gl','bay','worlds','infected','outfit','guard','titan','core','crossing','canal','station','hide','metal','patina'].map(async name=>{
  const url=URL.createObjectURL(new Blob([files(name+'.jpg')],{type:'image/jpeg'}))
  const t=tex[name]=await new T.TextureLoader().loadAsync(url);URL.revokeObjectURL(url)
  if(['diff','nor_gl','hide','metal','patina','station'].includes(name))t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=name==='diff'?4:2
 }))
 await document.fonts.load('32px Anton')
 const castings=figures(files('figures.bin'))
 env=world(scene,tex);cast=makeCast(scene,env.U,files('cast.bin'),castings);kit=gear(scene,env,castings.guards);hud=headsUp(scene)
 fx=effects(scene,kit,hud,audio,buzz);audio.volume(settings.volume/100);audio.music(settings.music/100)
 reset();cam.position.copy(position)
 // Prepare both static and instanced shader variants before a tracked session.
 game.start();game.tank=1;game.team=3;draw(.05)
 game.shot();fx.handle(game,'reward',game.crates[0]);draw(.014)
 renderer.compile(scene,cam);reset();draw(.05)
 $('#pc').disabled=$('#vr').disabled=false;$('#tip').textContent=''
 $('#vr').onclick=enterVR;$('#pc').onclick=beginPC;$('#again').onclick=confirm;$('#leave').onclick=home;$('#pause').onclick=()=>pause()
 renderer.domElement.addEventListener('pointerdown',e=>{
  if(ui.vr||ui.state==='home')return
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId)
 })
 renderer.domElement.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||ui.vr)return
  lookX=cap(lookX+(e.clientX-drag.x)*.003,-1.2,1.2);lookY=cap(lookY+(e.clientY-drag.y)*.003,-.64,1.06)
  drag.x=e.clientX;drag.y=e.clientY
 })
 renderer.domElement.addEventListener('lostpointercapture',()=>{drag=null})
 window.addEventListener('resize',size);window.addEventListener('keydown',e=>key(e,true));window.addEventListener('keyup',e=>key(e,false))
 window.addEventListener('blur',()=>{keys.clear();if(!ui.vr)pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 renderer.setAnimationLoop(loop)
 if(__QA__)window.lab={get game(){return game},ui,env,cam,renderer,kit,position,draw,get hud(){return hud},get fx(){return fx},audio,offline:seconds=>makeAudio(files,seconds),freeze(v){frozen=v},get lane(){return lane},setLevel(n){settings.level=n;reset();begin()},tick(t,l=0){for(let n=0;n<t*90;n++)game.tick(1/90,l);draw(.1)}}
}
boot().catch(e=>{console.error(e);$('#tip').textContent='読み込みに失敗しました。WebGL 2 対応のブラウザーで開き直してください。'})

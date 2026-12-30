import * as T from 'three'
import {cap,places,perks,upgrades,colors,bosses,weapons,W,rewardName} from './game.js'
const ice='#68edff',amber='#ffb24c',white='#f2fbff',red='#ff573a',dark='#07131d'
const jp='"Hiragino Sans","Noto Sans CJK JP",sans-serif'
function board(root,w,h,width,top=false){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const x=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 const m=new T.Mesh(new T.PlaneGeometry(width,width*h/w),new T.MeshBasicMaterial({map:texture,transparent:true,depthTest:!top,depthWrite:false}))
 m.renderOrder=top?25:8;root.add(m);m.visible=false
 let oldKey
 const rect=(a,b,c,d,col)=>{x.fillStyle=col;x.fillRect(a,b,c,d)}
 const label=(t,a,b,sz,col=white,align='center',font=jp)=>{
  x.fillStyle=col;x.font=(font===jp?'800 ':'')+sz+'px '+font;x.textAlign=align;x.textBaseline='middle';x.fillText(t,a,b)
 }
 function refresh(key,fn){
  m.visible=true
  if(oldKey===key)return
  oldKey=key;x.clearRect(0,0,w,h);fn(rect,label,x);texture.needsUpdate=true
 }
 return {m,refresh}
}
const fmt=n=>String(n).padStart(2,'0')
const side=l=>['左','中央','右'][l+1]
const names=['群れを迎撃','重装部隊','巨神襲来']
export function headsUp(root){
 const cards=[0,1,2,3].map(()=>board(root,512,254,2.675))
 const hud=board(root,1100,192,2.75,true),banner=board(root,1024,204,2.42,true),status=board(root,900,125,2.16,true)
 const alert=board(root,832,128,2.13,true),modal=board(root,1280,680,3.48,true),coach=board(root,1024,138,2.94,true)
 const health=board(root,343,62,1.44)
 let toast='',end=0,tint=ice,begin=0
 function inform(g,t,col=ice,duration=1.26){toast=t;begin=g.time;end=g.time+duration;tint=col}
 function update(g,p,ui){
  const {state,vr,width,height,low,best,phase,choice,counts,reason}=ui
  const on=state==='run',practice=state==='train'
  for(let i=0;i<4;i++){
   const base=g.crates[i>>1],c=i%2?base?.reserve:base,ca=cards[i],slot=c?.slot
   if(!slot){ca.m.visible=false;continue}
   const {x,y,z,a,scale,rear}=slot,j=upgrades[c.kind][1],col=colors[j]
   let active=g.lane===c.lane&&!rear,hp=Math.ceil(c.hp),left=Math.ceil((g.duration-g.elapsed)*4),name=hp?rewardName(c,g):'獲得'
   ca.m.position.set(x+Math.sin(a)*scale*.98,y+.812*scale,z+Math.cos(a)*scale*.98);ca.m.rotation.y=a;ca.m.scale.setScalar(scale)
   ca.refresh([hp,active,c.max,name,left,rear].join(),(r,t)=>{
    r(0,0,512,254,active?col:'#354753');r(5,5,502,244,dark)
    r(8,6,496,71,rear?'#1a3040':col)
    t(name,256,44,53,rear?col:dark)
    t(hp,256,159,137,active?col:white,'center','Anton')
    for(let x of [27,460])for(let l=0;l<4;l++)r(x,191-28*l,25,19,c.hp/c.max>(l/4)?col:'#283646')
    r(11,230,490,12,'#273b48');r(11,230,490*Math.max(0,left)/4/g.duration,12,left<8?red:col)
   })
  }
  const warningActive=game=>game.warning||game.time<end
  const focus=g.nearest(g.lane)
  if(on&&focus&&focus.type!==5&&(focus.max>=8||focus.shield>0)&&focus.z< -5.1&&!warningActive(g)){
   health.m.position.set(focus.x,focus.scale*2.32,focus.z)
   health.refresh([focus.id,focus.hp,focus.shield].join(),(r,t)=>{
    r(0,0,343,62,dark);r(8,15,255*focus.hp/focus.max,30,focus.shield>0?ice:red);t(Math.ceil(focus.hp+focus.shield),304,34,45,white,'center','Anton')
   })
  }else health.m.visible=false
  const dx=vr?0:p.x,eye=height
  hud.m.visible=on||practice
  if(hud.m.visible){
   const c=g.crates.find(v=>v.hp&&v.lane===g.lane)
   let bonus=g.rapid?'超連射 '+Math.ceil(g.rapid)+'s':g.frozen?'凍結 '+Math.ceil(g.frozen)+'s':g.gun===6&&g.heat?'出力 '+Math.round(100*g.heat)+'%':'戦車 ×'+g.tank
   const list=[-1,0,1].map(l=>{let box=g.crates.find(v=>v.lane===l&&v.hp>0)
    if(practice)return side(l)
    return g.nearest(l)?'迎撃':box?rewardName(box,g):'完了'})
   hud.m.position.set(dx,eye-(vr?1.32:1.76),-3.71)
   hud.m.rotation.x=.29
   hud.refresh([g.hp,g.team,g.armor,bonus,g.gun,g.lane,practice,...list,Math.round(p.x/width*20)].join(),(r,t)=>{
    for(let j=0;j<3;j++){
     const active=j===g.lane+1,x=252+201*j,col=list[j]==='迎撃'&&!practice?'#ff8667':ice
     r(x,0,193,58,active?col:'#06121eec');t(list[j],x+97,32,25,active?dark:col)
    }
    r(255,60,590,5,'#b2e1e899');r(550+cap(p.x/width,-1.27,1.27)*201-6,51,12,22,white)
    r(6,84,1088,104,'#04111df7');r(6,84,7,104,ice)
    t('耐久',36,131,29,white,'left');t(g.hp,120,141,60,g.hp<30?red:white,'left','Anton')
    r(35,170,216,7,'#253a48');r(35,170,216*g.hp/100,7,g.hp<30?red:ice)
    if(g.armor)t('+'+g.armor,253,132,29,ice)
    t('部隊',328,137,28,white,'left');t(g.team,431,141,52,ice,'center','Anton')
    t(weapons[g.gun],691,138,33,amber);t(bonus,963,138,31,ice)
    for(let x of [294,503,856])r(x,111,2,53,'#5d7379')
   })
  }
  let boss=g.boss
  status.m.visible=on
  if(on){
   status.m.position.set(dx+(vr?0:-Math.min(2.61,ui.halfView-1.18)),eye+(vr?2.12:boss?1.94:1.538),-3.87)
   const sec=Math.ceil(g.duration-g.elapsed+(g.rows.length-g.row-1)*g.duration+5)
   status.refresh([g.level,g.part,g.row,g.score,Math.round(boss?.hp||0),boss?sec:0].join(),(r,t)=>{
    r(0,6,900,98,'#05121dea');r(0,6,7,98,boss?red:ice)
    t(boss?bosses[g.place]:fmt(g.level+1)+'   '+g.title,26,58,g.title.length>8?26:29,white,'left')
    t(boss?Math.ceil(boss.hp)+'   /   '+sec+'秒':'区間 '+(g.part+1)+'    '+(g.row+1)+' / '+g.rows.length,508,58,30,boss?amber:ice)
    t(String(g.score).padStart(6,'0'),869,63,52,white,'right','Anton')
    r(0,104,900,9,'#061728');r(0,104,900*(boss?boss.hp/boss.max:(g.row+1)/g.rows.length),9,boss?red:ice)
   })
  }
  const warning=g.warning,blocked=warning&&(warning.lane===g.lane||warning.other===g.lane)
  banner.m.visible=on&&!!warning
  if(banner.m.visible){
   banner.m.position.set(dx,eye+.88,-3.86)
   banner.refresh([blocked,warning.lane,warning.other,Math.ceil(warning.left*10)].join(),(r,t)=>{
    r(125,33,774,137,blocked?'#ac2313f2':'#033434f1')
    const s=blocked?(warning.other!==9?side(-warning.other-warning.lane)+'へ回避　２列攻撃':side(warning.lane)+'に衝撃波　横へ回避'):'回避中　赤い列を避ける'
    t(s+'   '+warning.left.toFixed(1),512,106,53,white)
   })
  }
  alert.m.visible=on&&g.time<end&&!warning
  if(alert.m.visible){
   alert.m.position.set(dx+(boss?(vr?2.4:Math.min(2.38,ui.halfView-1.23)):0),eye+(boss?1.98:vr?-.8:-1.115),-3.97)
   const gain=toast.startsWith('獲得')
   const pop=gain?Math.sin(cap((g.time-begin)*3,0,1)*Math.PI):0
   alert.m.scale.setScalar(gain?1.14+.09*pop:1)
   alert.refresh(toast+tint,(r,t)=>{
    r(67,7,698,112,'#041322f4')
    if(gain){r(67,6,698,5,tint);r(67,114,698,5,tint)
      for(let i=0;i<3;i++)for(let d of [-1,1])r(410+d*(372+i*21),26+i*9,13,80-i*18,tint)}
    t(toast,416,67,toast.length>13?41:49,tint)})
  }
  coach.m.visible=practice
  if(practice){
   coach.m.position.set(0,eye-.04,-3)
   coach.refresh(phase+' '+width,(r,t)=>{
    r(0,0,1024,138,'#041322ef');r(0,0,9,138,ice)
    t(['左へ一歩　左の区画に立つ','中央の区画へ戻る','右へ一歩　右の区画に立つ','中央へ戻ると自動連射開始'][phase],512,70,52,white)
   })
  }
  modal.m.visible=!on&&!practice
  if(!modal.m.visible)return
  let next=state==='break',dead=state==='lost',paused=state==='pause',pick=next&&g.part===2
  let title=paused?'一時停止':dead?'防衛線を突破された':pick?g.title+'　防衛成功':next?'区間突破':g.title
  let btn=vr?'A  または トリガー':'SPACE'
  const lines=paused?[reason||'中央の立ち位置を確認してください',vr?'X で正面と中央を設定し直す':'A・D 長押しで移動　離すと中央','再開']:dead?['撃破 '+g.kills+'　 横移動 '+g.moves+'　 回避 '+g.dodges,'自己ベスト  '+best,'再挑戦']:pick?['次の戦場　'+places[(g.place+1)%places.length]+(vr?'　 左右移動で装備選択':'　 A・D 長押しで装備選択'),vr?'左右に移動して選ぶ':'A・D を押したまま選ぶ','次の戦場へ']:next?['撃破 '+g.kills+'　 横移動 '+g.moves+'　 回避 '+g.dodges,'耐久 ＋15　　次は '+names[g.part+1],'次の区間へ']:['周囲と境界を確認し、中央に立って正面を向く','左右 '+Math.round(width*100)+' cm の横移動で射線を変更','中央を設定して練習']
  if(!vr&&!next&&!dead&&!paused)lines.splice(0,3,'A・D 長押しで移動　離すと中央','敵を迎撃し、補給箱を 0 まで撃って強化','迎撃を開始')
  modal.m.position.set(dx,eye-.035,-3.62)
  modal.refresh([state,choice,reason,g.part,g.level,g.score,vr,width].join(),(r,t)=>{
   r(0,0,1280,680,'#04111df7');r(0,0,1280,8,dead?red:ice)
   t('G I G A N T I D E     /     '+fmt(g.level+1)+'     '+String(g.score).padStart(6,'0'),640,67,33,ice)
   t(title,640,168,76,white)
   t(lines[0],640,284,42,white)
   if(pick){
    for(let j=0;j<3;j++){let v=choice===j;r(80+376*j,348,359,89,v?ice:'#19303c');t(perks[j],259+376*j,394,37,v?dark:white)}
   }else t(lines[1],640,376,40,ice)
   t(btn+'   /   '+lines[2],640,504,49,amber)
   t(vr?'B　一時停止　　　Y 長押し　終了':'P　一時停止　　　Esc　タイトル',640,606,32,'#bfd5da')
  })
 }
 return {update,inform}
}

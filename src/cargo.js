import {uniformMaterial} from './figures.js'
import * as T from 'three'
import {Builder,surface} from './mesh.js'
import {upgrades,colors,gun,countGain,reserveHeight,cap} from './game.js'
const pi=Math.PI
const steel=0x8ea2ae,dark=0x18212a,iron=0x455461,amber=0xffb02b
function accessory(kind){
 const b=new Builder(true),col=colors[upgrades[kind][1]]
 const line=(p,q,r,c=col)=>b.bar(p,q,r,c,r,2,8)
 if(kind==='heal'){
  b.box(0,.78,0,1.87,1.37,.77,0xc3d5cb)
  b.box(0,.79,-.399,1.56,1.18,.062,0x163842)
  for(const s of [-1,1]){
   b.box(.81*s,.8,0,.131,1.5,.85,dark)
   b.box(.81*s,1.18,-.428,.078,.32,.041,col,null,0,2)
   b.box(.37*s,1.54,0,.102,.24,.16,iron)
  }
  b.box(0,1.68,0,.856,.09,.16,dark)
  b.box(0,.79,-.461,.297,.95,.08,col,null,0,2);b.box(0,.79,-.463,.928,.286,.08,col,null,0,2)
 }else if(kind==='shield'){
  for(let i=-4;i<=4;i++){
   let h=1.76-Math.abs(i)*.144
   b.box(i*.213,1.84-h*.5,.013*i*i,.234,h,.26,i%2?iron:steel)
   b.box(i*.213,1.84-h*.5,.013*i*i-.14,.186,h-.168,.04,dark)
   b.box(i*.213,1.84-h*.5,.013*i*i-.17,.148,.34,.034,col,null,0,2)
  }
  b.box(0,1.861,.08,2,.076,.4,iron)
 }else if(kind==='emp'){
  for(const i of [-1,0,1]){
   const x=.54*i,y=.37-.15*Math.abs(i)
   b.bar([x,y,0],[x,y+1.18,0],.172,iron)
   b.bar([x,y+.92,0],[x,y+1.43,0],.18,0xf25519,.016)
   line([x,y+.64,0],[x,y+.76,0],.185,amber)
   b.box(x,y+.04,0,.62,.313,.048,dark)
   b.box(x,y+.04,0,.043,.313,.64,dark)
  }
 }else if(kind==='freeze'){
  for(let j=0;j<6;j++){
   const x=Math.cos(j*pi/3),y=Math.sin(j*pi/3)
   line([0,.99,0],[x,.99+y,0],.064)
   for(let s of [-1,1])line([x*.56,.99+.56*y,0],[.77*x+s*.24*y,.99+.77*y-s*.24*x,0],.049)
  }
  b.orb(0,.99,0,.25,.25,.25,0xa7fcff,null,2)
 }else{
  for(let i=-2;i<=2;i++){
   const x=.292*i,y=.22-.099*Math.abs(i)
   b.bar([x,y,0],[x,y+.92,0],.131,0xbd853b)
   b.bar([x,y+.92,0],[x,y+1.35,0],.125,col,.012,2)
   b.bar([x,y+.067,0],[x,y+.125,0],.134,dark)
  }
  for(let j=0;j<(kind==='rapid'?2:1);j++)for(const s of [-1,1])line([0,1.64+j*.3,0],[.61*s,1.327+j*.3,0],.081)
 }
 return b.build()
}
function frame(){
 const b=new Builder(true)
 b.box(0,1.51,0,3.19,.147,1.92,dark)
 b.box(0,1.591,0,3.07,.046,1.85,iron)
 for(const s of [-1,1]){
  b.box(s*1.51,.876,0,.31,1.423,1.8,iron)
  for(const z of [-.606,.606]){
   const x=1.67*s
   b.bar([x,.16,z],[x,.49,z],.238,dark,.29)
   b.bar([x,.32,z],[x,.36,z],.296,amber,.29,2)
   b.bar([x,.47,z],[x,1.31,z],.194,steel)
   b.bar([x,1.23,z],[x,1.56,z],.224,dark)
  }
  for(let j=0;j<7;j++)b.box(s*1.54,.37+j*.147,.91,.21,.075,.043,0xab6325,[0,0,s*.28])
 }
 return b.build()
}
// Rear pods share the front pod's opening deadline. Interpolate in world space.
export function cargo(root,env,models){
 const lit=surface(env.U,true),props={...models,frame:frame()},batches={}
 for(const k of ['heal','emp','shield','freeze','boost','rapid'])props[k]=accessory(k)
 const tmp=new T.Object3D(),parent=new T.Object3D(),tone=new T.Color(),place=new T.Matrix4()
 function batch(key,geo,material=lit,n=8){
  let m=batches[key]=new T.InstancedMesh(geo,material,n)
  m.frustumCulled=false;m.count=0;root.add(m)
 }
 for(const k of Object.keys(props))if(k!=='guns')batch(k,props[k],k==='man'?uniformMaterial(env.U,true):k==='frame'||k==='box'?env.mat:lit,k==='man'?48:8)
 models.guns.forEach((geo,i)=>batch('w'+i,geo))
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:env.U,vertexShader:`
 varying vec2 v;varying vec3 c;
 void main(){v=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;varying vec3 c;uniform float time;
 void main(){
   float r=length(v),angle=atan(v.y,v.x);
   float ring=exp(-abs(r-.78)*115.)+.50*exp(-abs(r-.83)*150.);
   float slot=step(.17,fract(5.*angle+time*.24));
   float thin=smoothstep(.62,.99,cos(angle*4.-time*.8));
   float glow=pow(max(0.,1.-r),1.3);
   float light=ring*slot*(.67+thin)+glow*.6+exp(-abs(r-.76)*14.)*.17;
   vec3 tint=mix(vec3(.012,.032,.058),sqrt(c),min(1.,light));
   gl_FragColor=vec4(tint,.79*(1.-smoothstep(.72,1.,r))+.46*light);
  }`})
 batch('ring',new T.PlaneGeometry(),glow)
 batches.ring.renderOrder=4
 batch('trim',new T.BoxGeometry(),new T.MeshBasicMaterial(),100)
 function put(k,x,y,z,w,h,d,ry=0,rx=0,rz=0,tint=null){
  const b=batches[k]
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix()
  place.multiplyMatrices(parent.matrix,tmp.matrix)
  b.setMatrixAt(b.count,place);if(tint)b.setColorAt(b.count,tint);b.count++
 }
 function model(k,lane,time,now,bob,gain){
  const j=gun[k]
    if(j){
     const angle=(lane<0?-1:1)*(1.95+.36*Math.sin(time)),s=j===1?2.59:2.73
     const xx=Math.sin(angle)*.189*s,zz=Math.cos(angle)*.189*s
     put('w'+j,xx,2.788+bob,zz,s,s,s,angle,.201,.068)
     if(j===1)put('spin',xx,2.788+bob,zz,s,s,s,angle,.201,now*5+.068)
    }else if(k==='tank'){
     const s=.488,ang=(lane>0?1:-1)*(2.268+.28*Math.cos(time))
     put(k,.43*Math.sin(ang),1.92+bob,.43*Math.cos(ang),s,s,s,ang,-.116)
    }else if(['pair','squad','double'].includes(k)){
     let n=Math.max(1,gain),s=n<=2?1.134:n<=4?.882:.718,cols=Math.min(n,n>4?5:4)
     for(let i=0;i<n;i++){
      let row=Math.floor(i/cols),x=(i%cols-(Math.min(n-row*cols,cols)-1)/2)*(n<=2?1.15:n<=4?.742:.581)
      put('man',x,1.64+.477*row,.144-.66*row,s,s,s,pi-.36*x+.094*Math.sin(time+i),.016*Math.sin(time*4+i))
     }
    }else put(k,0,1.78+bob,0,1.07,1.07,1.07,pi+.46*Math.sin(time))
 }
 return (g,pos,flights)=>{
  for(const k in batches)batches[k].count=0
  let idx=0
  // Slots on the crates are reused by the HUD, keeping numbers fixed to their mating surfaces.
  for(const c of g.crates){
   for(const item of [c,c.reserve]){
    if(!item)continue
    const rear=c!==item,dt=g.time-c.opened,u=rear?(c.opened==null?1:1-cap((dt-.095)/.545,0,1)):0
    const t=u*u*(3-2*u),open=!item.hp
    if(open&&(!item.opened||dt>=.34)){item.slot=null;continue}
    const travel=item.arrived===undefined||!rear?0:Math.pow(1-cap((g.time-item.arrived)/.418,0,1),2)
    const x=c.x*(1+.255*t),y=t*reserveHeight(c.z)+travel*1.75,z=c.z-5.8*t-travel*2.65
    const a=Math.atan2(pos.x-x,pos.z-z),scale=(1-.099*t)*(1-.945*travel)*(open?1-.96*cap((dt-.16)/.18,0,1):1)
    const slot=item.slot??={};Object.assign(slot,{x,y,z,a,scale,rear:t>.1})
    parent.position.set(x,y,z);parent.rotation.set(0,a,0);parent.scale.setScalar(scale);parent.updateMatrix()
    const k=item.kind,now=g.time,shine=item.hit>0?1.58:1
    tone.set(colors[upgrades[k][1]]).multiplyScalar(shine)
    put('box',0,.049,0,1.16,1,1.111)
    put('frame',0,0,0,1,1,1)
    put('trim',0,1.529,.981,3.06,.048,.024,0,0,0,tone)
    put('trim',0,.115,.965,3.13,.037,.066,0,0,0,tone)
    for(let s of [-1,1]){
     put('trim',s*1.39,.81,.963,.055,1.36,.035,0,0,0,tone)
     if(t>.01)put('trim',s*1.667,-.032,.62,.17,.38*t,.18,0,0,0,tone)
    }
    if(open)continue
    const time=now*.89+idx++*1.4,bob=.084*Math.sin(time*2.22)
    put('ring',0,2.68,-.894,3.83,3.4,1,0,0,0,tone)
    for(let i=0;i<8;i++){
     const v=(i*.357+now*.44)%1
     put('trim',(i%2?-1:1)*(1.24+.29*Math.sin(i*3.72+now)),1.63+v*1.88,-.38,.018,.1*(1-v),.024,0,0,0,tone)
    }
    item.turn=time
    model(k,c.lane,time,now,bob,countGain(k,g.team))
   }
  }
  // Use the very same prop, angle and bob phase right through lift-off.
  for(const r of flights){
   if(r.shown)continue
   const t=r.t,scale=(1-.96*t*t)*(1-.44*t)
   parent.position.copy(r.head);parent.scale.setScalar(scale)
   parent.rotation.set(.13*Math.sin(t*pi),r.angle*(1-t)+t*(r.lane||1)*.37,.29*Math.sin(t*pi),'YXZ')
   parent.updateMatrix()
   parent.position.add(tmp.position.set(0,-2.62*scale,0).applyQuaternion(parent.quaternion))
   parent.updateMatrix()
   model(r.kind,r.lane,r.turn+t*.93,g.time,.084*Math.sin(r.turn*2.22),r.n)
  }
  for(const k in batches){
   let m=batches[k];m.visible=m.count>0
   if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  }
 }
}

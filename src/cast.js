import * as T from 'three'
import {Builder,light,vec,surface} from './mesh.js'
import clips from './steps.js'
import {cap,W} from './game.js'
function decode(raw){
 const a=new DataView(raw);let off=0
 const next=()=>{const n=a.getUint32(off,true);off+=4;return n}
 return Array.from({length:7},()=>Array.from({length:3},()=>{
  const n=next(),k=next(),start=off
  off+=n*10;const ix=new Uint16Array(raw,off,k);off+=k*2
  return (b,s,scale=1)=>{
   const first=b.p.length/3
   for(let i=0;i<n;i++){
    const j=start+i*10,x=a.getInt16(j,true)*.0001*s*scale,y=a.getInt16(j+2,true)*.0001*scale+(1-scale)*1.73,z=a.getInt16(j+4,true)*.0001*scale
    b.p.push(x,y,z);b.n.push(a.getInt8(j+6)/127*s,a.getInt8(j+7)/127,a.getInt8(j+8)/127)
    const ao=a.getUint8(j+9)/255
    b.c.push(ao,ao,ao,-1);b.b.push(b.joint)
   }
   for(let i=0;i<k;i++)b.i.push(first+ix[s<0?k-1-i:i])
  }
 }))
}
function build(parts,big,lod,armor){
 const b=new Builder(),bone=0xac8e6a,hide=0x554a48,fire=0xff5214
 const part=(i,j,s=1,k=1)=>{b.joint=j;parts[i][lod](b,s,k)}
 part(big?0:4,0);part(3,3,1,big?1:.83)
 const h=big?1:.83
 for(let s of [-1,1]){
  b.joint=3
  const eye=s*.059*h
  b.orb(eye,1.73,-.288*h,.049*h,.022*h,.026*h,0x1b0906,[0,0,s*.3],0,7)
  b.orb(eye,1.732,-.309*h,.037*h,.012*h,.011*h,fire,[0,0,s*.33],2,7)
  if(lod<2){
   b.orb(eye,1.732,-.318*h,.012,.008,.006,0xffdd88,null,3,6)
   for(let j=0;j<5;j++){
    const x=s*(.007+j*.012)*h,z=(-.351+j*j*.0018)*h,y=1.73-.071*h
    b.bar([x,y,z],[x*1.04,y-(j===3?.066:.036+.009*Math.sin(j*4)),z-.003],.008*h,bone,.001,.02,5)
    b.bar([x,1.73-.19*h,z+.024],[x*.94,1.73-.17*h,z+.014],.006*h,bone,.001,.02,5)
   }
  }
  if(big){
   for(let j=0;j<13;j++){
    const point=t=>[s*(.102+.134*Math.sin(t*2.38)),1.838+.35*t,-.157+.148*t*t]
    b.bar(point(j/13),point((j+1)/13),.079*(1-j/13),j%2?0xb68a61:0x8f735c,.067*(1-(j+1)/13),.08,9)
   }
   for(let j=0;j<4;j++)b.bar([.09*s,1.69-j*.033,-.222],[s*(.191-j*.008),1.755-j*.048,-.077],.036,hide,.002)
  }
  part(big?1:5,s,s);part(big?2:6,2*s,s)
  if(big){
   b.joint=0
   for(let j=0;j<5;j++){
    let x=.302-.023*j,y=1.507-.083*j,z=-.19+j*.003
    b.bar([s*x,y,z+.053],[s*(x-.122),y-.078,z-.063],.047,bone,.032,.12,9)
    b.bar([s*(x-.122),y-.078,z-.063],[s*.058,y-.107,z-.072],.032,bone,.003,.12,9)
    b.bar([s*(x-.144),y-.098,z-.061],[s*.022,y-.13,z-.066],.014,fire,.005,2,7)
   }
   b.joint=s
   for(let j=0;j<8;j++){
    const u=j/7,p=[s*(.258+.259*u),1.597-.089*u,.018+Math.sin(j*14)*.086]
    b.orb(...p,.118,.108,.093,hide,null,.14,8)
    b.bar(p,[p[0]+s*(.065+u*.207),p[1]+.265-.155*u,p[2]+.085],.075,bone,.003,.11,8)
   }
   for(let j=0;j<4;j++){
    b.bar([s*.616,.96-j*.12,.021-j*.036],[s*(.872-.02*j),1.083-j*.147,.103-j*.025],.062,hide,.002)
    b.bar([s*.57,.21+(j===0||j===3?.068:0),-.369+j*.063],[s*.467,.143+(j===0||j===3?.068:0),-.4+j*.065],.03,bone,.001)
   }
  }else if(armor){
   b.joint=s;b.orb(s*.241,1.477,0,.102,.09,.128,0x464f54,[0,0,s*.27],.7,8)
   b.joint=0;b.box(s*.1,1.37,-.145,.186,.225,.066,0x484b45,[0,-s*.25,0],lod?0:.015)
   b.box(s*.098,1.44,-.186,.12,.022,.027,0xeb641d,[0,-s*.25,0])
   b.joint=3;if(s>0)b.orb(0,1.805,-.113,.147,.122,.167,0x545c5a,[-.11,0,0],.59,10)
  }
 }
 b.joint=3
 b.orb(0,1.73-.14*h,-.264*h,.06*h,.077*h,.042*h,0x240708,null,0,8)
 if(big){
  b.joint=0
  b.orb(0,1.26,-.18,.116,.204,.104,fire,null,2.2)

 }
 const g=b.build(),inst=new T.InstancedBufferGeometry().copy(g)
 for(let k of ['pose','legA','legB','arm','body','status'])inst.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(64*4),4))
 return inst
}
const vertex=`
 attribute vec4 paint,pose,legA,legB,arm,body,status;
 attribute float joint;
 varying vec4 color,info;varying vec3 point,nrm,local;
 void bend(inout vec2 v, inout vec2 n, vec2 pivot,float a){
  float s=sin(a),c=cos(a);mat2 r=mat2(c,s,-s,c);
  v=r*(v-pivot)+pivot;n=r*n;
 }
 void main(){
  vec3 p=position, n=normal;
  float j=abs(joint);
  bool big=status.x==5.||status.x==3.;
  if(j==2.){
    vec4 v=joint>0.?legA:legB;
    bend(p.yz,n.yz,vec2(.104,.01),v.z*(1.-smoothstep(.052,.17,p.y)));
    bend(p.yz,n.yz,vec2(.49,-.139),v.y*(1.-smoothstep(.398,.582,p.y)));
    bend(p.yz,n.yz,vec2(.891,.01),v.x);
  }else{
    if(j==3.){
      bend(p.yz,n.yz,vec2(1.61,-.13),body.x*-.7-.04+status.w*.18);
      bend(p.xy,n.xy,vec2(0,1.645),body.z*2.4);
    }
    if(j==1.){
      vec2 a=joint>0.?arm.xy:arm.zw;
      bend(p.yz,n.yz,big?vec2(1.035,.117):vec2(1.13,.103),a.y*(1.-smoothstep(.97,1.18,p.y)));
      bend(p.yz,n.yz,vec2(1.47,0),a.x);
      bend(p.xy,n.xy,vec2((big?.39:.24)*joint,1.47),joint*(big?.074:.025));
    }
    bend(p.yz,n.yz,vec2(.88,0),body.x);
    bend(p.xz,n.xz,vec2(0),body.y);
    bend(p.xy,n.xy,vec2(0,.88),body.z);
  }
  p.y+=body.w;
  bend(p.yz,n.yz,vec2(0,0),status.z*1.43);
  p.y-=status.z*status.z*.58;
  bend(p.xz,n.xz,vec2(0),legA.w);
  point=pose.xyz+vec3(-p.x,p.y,-p.z)*pose.w;
  nrm=vec3(-n.x,n.y,-n.z);
  local=position;color=paint;info=status;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`
const fragment=light+`
 varying vec4 info;uniform vec3 core;uniform float freeze;
 void main(){
  if(point.y<.005)discard;
  vec3 eye=cameraPosition-point,n=normalize(nrm);
  vec2 uv=(local.xy+vec2(.5,.6)*local.z)*1.7;
  vec3 tex=texture2D(skin,uv).rgb;
  float big=step(2.99,info.x)*(1.-step(3.5,info.x))+step(4.9,info.x);
  float g=dot(tex,vec3(.39,.41,.2));
  vec3 tint=info.x==5.?core:(info.x==4.?vec3(.45,1.,.07):info.x==6.?vec3(.09,.73,1.):info.x==7.||info.x==9.?vec3(1.,.062,.51):info.x==8.?vec3(.76,.16,1.):vec3(1.,.21,.052));
  vec3 base=mix(vec3(.73,.67,.56),vec3(.43,.397,.389),big);
  float edge=.035*sin(local.x*65.+local.z*18.)+.043*g;
  if(big<.5){
    if(local.y<.998+edge&&abs(local.x)<.252)base=local.y<.23?vec3(.15,.135,.123):vec3(.22,.26,.286);
    if(local.y>1.001+edge&&local.y<1.49+edge&&abs(local.x)<.285&&local.z>-.12+edge*.32)
       base=mix(vec3(.176,.234,.26),vec3(.53,.19,.081),step(.6,info.y));
    if(info.x==1.)base*=vec3(1.3,.61,.46);
  }
  vec3 albedo=color.a<0.?base*(.33+tex*1.55)*color.r:color.rgb*(.55+tex);
  vec3 N=normalize(n+vec3(dFdx(g),dFdy(g),0.)*.52);
  vec3 c=shade(albedo,N,normalize(eye),max(.05,color.a),.26+g*1.16);
  if(color.a<0.){
    float v=length((local-vec3(0,1.285,-.205))*vec3(1.,.65,1.));
    float crack=(1.-smoothstep(.05,.21,g))*(.57+.43*sin(13.*local.y+27.*local.x));
    if(big>.5||info.x==4.||info.x>5.)c+=tint*((1.-smoothstep(.04,.42,v))*.75+crack*1.27);
    float eyes=length(vec3(abs(local.x)-.054,local.y-1.73,(local.z+.31-.053*(1.-big))*.55));
    c+=tint*max(0.,1.-eyes*14.)*.62;
  }else if(color.a>1.){
   c=color.a>2.5?mix(tint,vec3(1.),.77):tint*1.52;
   if(color.a>2.1&&local.y<1.5){
    float h=texture2D(skin,uv*1.86+vec2(0.,.08*time)).r;
    float center=1.-smoothstep(.012,.111,length((local.xy-vec2(0,1.27))*vec2(1.,.55)));
    c=2.4*tint*max(0.,.82-h)+vec3(1.52,.83,.47)*center*(.6+1.74*h);
   }
  }
  c=mix(c,vec3(.42,.87,1.),freeze*.4)+vec3(.65,.33,.15)*info.w*.3;
  c*=.46+.54*smoothstep(0.,.34,point.y);
  gl_FragColor=vec4(mist(c,length(eye)*.72),1.);
 }`
function carapace(type){
 const b=new Builder(true)
 if(type===6){
  for(let i=-3;i<=3;i++){
   let x=i*.119,z=.61-.011*i*i
   b.box(x,1.03,z,.131,1.142,.095,0x24323b,[0,i*.126,0])
   b.box(x,1.08,z+.046,.106,.847,.044,0x48636e,[0,i*.126,0])
   for(let y of [.66,1.44])b.box(x,y,z+.079,.12,.056,.028,0x45dcff,null,0,2)
   b.box(x,1.04+.055*Math.abs(i),z+.077,.101,.092,.041,0x7cdcff,null,0,2)
  }
 }else if(type===7){
  for(let s of [-1,1])for(let i=0;i<5;i++){
   let p=i*7.51,x=s*(.18+.157*Math.sin(p)),y=1.32+.19*Math.sin(i*3)
   b.orb(x,y,.22+.073*Math.cos(p),.133,.162,.118,0x972342)
   b.orb(x,y,.316+.073*Math.cos(p),.062,.069,.044,0xff1177,null,2)
  }
 }else{
  for(let i=-4;i<=4;i++){
   let a=i*.348
   b.bar([.228*Math.sin(a),1.586+.23*Math.cos(a),-.08],[.653*Math.sin(a),1.59+.699*Math.cos(a),-.39],.073,0x583557,.004)
   b.bar([.47*Math.sin(a),1.59+.47*Math.cos(a),-.229],[.715*Math.sin(a),1.59+.747*Math.cos(a),-.385],.032,0xd553ff,.002,2)
  }
 }
 return b.build()
}
export function makeCast(root,U,bin){
 const models=[],parts=decode(bin),mat=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment})
 for(let k=0;k<3;k++)for(let lod=0;lod<3;lod++){
  let g=build(parts,k===2,lod,k===1),m=new T.Mesh(g,mat)
  m.frustumCulled=false;g.instanceCount=0;models.push(m);root.add(m)
 }
 const plates={},tmp=new T.Object3D(),skin=surface(U)
 for(let k of [6,7,8]){
  const p=plates[k]=new T.InstancedMesh(carapace(k),skin,12)
  p.frustumCulled=false;root.add(p)
 }
 const track=Array(12)
 return (game,low)=>{
  for(const m of models)m.geometry.instanceCount=0
  for(let k of [6,7,8])plates[k].count=0
  for(const u of game.units){
   const boss=u.type===5,big=boss||u.type===3
   const dist=-u.z/u.scale
   let lod=boss?(low?1:0):dist<(low?3.4:5.15)?0:dist<(low?7.8:12.5)?1:2
   const g=models[(big?6:u.type===2||u.type===6?3:0)+lod].geometry,j=g.instanceCount++,a=g.attributes
   const clip=boss?(u.speed?clips.walk:clips.idle):clips.jog,t=((u.speed?u.step:game.time*.44)%1)*clip.length,k=Math.floor(t)
   for(let i=0;i<12;i++)track[i]=T.MathUtils.lerp(clip[k][i],clip[(k+1)%clip.length][i],t-k)*.001
   const flash=u.hit/.105,die=cap(u.death/(boss?1.46:.44),0,1)
   // Let distant reinforcements emerge from the road haze without a hard cut.
   const emergence=u.z< -23&&!boss?Math.max(0,1-u.age/.41)**2:0
   a.pose.setXYZW(j,u.x,-emergence*u.scale*1.9,u.z,u.scale)
   a.status.setXYZW(j,u.type,u.phase,die*die,flash)
   let floor=5
   const swing=boss&&game.warning?cap((2.63-game.warning.left)*1.35,0,1)*cap((game.warning.left-.72)*2.9,0,1):0
   for(let side=0;side<2;side++){
    let i=side*5,h=track[i]-.356,b=track[i+1]+.369,f=cap(track[i+2],-1,.46)
    const y=.891-.401*Math.cos(h)+.149*Math.sin(h)-.386*Math.cos(b)-.149*Math.sin(b)+Math.min(-.098*Math.cos(f)+.278*Math.sin(f),-.092*Math.cos(f)-.047*Math.sin(f))
    floor=Math.min(floor,y)
    ;(side?a.legB:a.legA).setXYZW(j,h,b-h,f-b,.032*Math.sin(u.age*4+u.id))
    const r=track[i+3],v=track[i+4]
    a.arm.array.set([.43+(big?.4:.66)*r+(side?.26:0)+swing*1.77,cap(.66*(v-r)-.45,-.32,.85)-swing*.47],j*4+side*2)
   }
   if(u.hp>0&&plates[u.type]&&(u.type!==6||u.shield)){
    const shell=plates[u.type]
    tmp.position.set(u.x,-floor*u.scale,u.z);tmp.scale.setScalar(u.scale)
    tmp.rotation.set(.038*flash,.083*Math.sin(6.28*u.step),.038*Math.cos(6.28*u.step));tmp.updateMatrix()
    if(shell.count<12)shell.setMatrixAt(shell.count++,tmp.matrix)
   }
   a.body.setXYZW(j,(big?-.204:-.26)+flash*.082+.14*swing,track[10]*.42,.039*Math.sin(6.28*u.step)+.071*(u.phase-.5),-floor)
  }
  for(let k of [6,7,8]){plates[k].visible=!!plates[k].count;plates[k].instanceMatrix.needsUpdate=true}
  for(const m of models){
   m.visible=m.geometry.instanceCount>0
   if(m.visible)for(const attr of Object.values(m.geometry.attributes))if(attr.isInstancedBufferAttribute)attr.needsUpdate=true
  }
 }
}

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
function build(parts,big,lod,heads){
 const b=new Builder(),bone=0xac8e6a,hide=0x554a48
 const part=(i,j,s=1,k=1)=>{b.joint=j;parts[i][lod](b,s,k)}
 part(big?0:4,0)
 // Fit the old collar to the new skull and preserve the torso material
 // independently of arm swings.
 if(!big)for(let i=0;i<b.p.length;i+=3){
  b.c[i/3*4+3]=-1.2
  const y=b.p[i+1]
  if(y>1.505){
   const v=cap((y-1.505)/.082,0,1)
   b.p[i]*=1-.27*v
   b.p[i+1]=1.505+(y-1.505)*.38
   b.p[i+2]+=.048*v
  }
 }
 b.joint=3
 const face=big?heads.titan:heads.infected
 face[lod](b)
 for(let s of [-1,1]){
  const start=b.c.length
  part(big?1:5,s,s)
  if(!big)for(let i=start+3;i<b.c.length;i+=4)b.c[i]=-.75
  part(big?2:6,2*s,s)
  if(big){
   b.joint=s
   for(let j=0;j<4;j++){
    const u=j/3,p=[s*(.304+.181*u),1.573-.037*u,-.046+.049*Math.cos(j*6.1)]
    b.orb(...p,.095,.105,.123,hide,null,.14,7)
    b.bar(p,[p[0]+s*(.069+u*.103),p[1]+.196-.091*u,p[2]+.034],.065,hide,.004,.11,7)
   }
   for(let j=0;j<4;j++){
    b.bar([s*.616,.96-j*.12,.021-j*.036],[s*(.872-.02*j),1.083-j*.147,.103-j*.025],.062,hide,.002)
    b.bar([s*.57,.21+(j===0||j===3?.068:0),-.369+j*.063],[s*.467,.143+(j===0||j===3?.068:0),-.4+j*.065],.03,bone,.001)
   }
  }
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
      float jaw=(1.-smoothstep(big?1.516:1.565,big?1.587:1.628,p.y))*smoothstep(.14,.23,-p.z);
      p.y-=jaw*(.006+.009*sin(5.*status.y+body.w*29.)+.014*status.w);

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
 varying vec4 info;uniform sampler2D titan,infected,thorax,outfit;uniform vec3 core;uniform float freeze;
 void main(){
  if(point.y<.005)discard;
  vec3 eye=cameraPosition-point,n=normalize(nrm);
  float big=(info.x==3.||info.x==5.)?1.:0.;
  vec3 tint=info.x==5.?core:(info.x==4.?vec3(.45,1.,.07):info.x==6.?vec3(.09,.73,1.):info.x==7.||info.x==9.?vec3(1.,.062,.51):info.x==8.?vec3(.76,.16,1.):vec3(1.,.21,.052));
  vec3 c;
  if(color.a< -1.5){
    vec2 a=color.xz,b=color.yz;
    float side=clamp(-color.a-2.,0.,1.);
    vec3 face=big>.5?mix(texture2D(titan,a).rgb,texture2D(titan,b).rgb,side):mix(texture2D(infected,a).rgb,texture2D(infected,b).rgb,side);
    float e=pow(1.-clamp(dot(n,normalize(eye)),0.,1.),3.);
    float key=max(0.,dot(n,vec3(.68,.48,-.54)));
    float shine=pow(max(0.,dot(reflect(-normalize(eye),n),vec3(.48,.68,.54))),25.);
    c=face*(.71+.26*fillCol+.83*key*rimCol+.135*n.y)+fillCol*shine*.113+e*(rimCol*.19+fillCol*.11);
    vec2 uvEye=vec2(abs(a.x*1536.-(big>.5?383.:342.))-(big>.5?101.:114.),a.y*1024.-(big>.5?614.:675.));
    float lens=length(uvEye*vec2(.82,1.));
    float light=1.-smoothstep(5.,21.,lens);
    float embers=smoothstep(.158,.51,face.r-face.b)*big;
    c+=tint*(embers*.69+(light*1.19+.49*exp(-lens*.03))*(1.-side));
    c*=.76+.24*smoothstep(1.36,1.59,local.y);
  }else{
   vec2 uv=(local.xy+vec2(.5,.6)*local.z)*1.7;
   vec3 tex=texture2D(skin,uv).rgb;
   float g=dot(tex,vec3(.39,.41,.2));
   vec3 base=mix(vec3(.86,.78,.69),vec3(.43,.397,.389),big);
   float edge=.035*sin(local.x*65.+local.z*18.)+.043*g;
   if(big<.5){
     if(local.y<.998+edge&&abs(local.x)<.252)base=local.y<.23?vec3(.15,.135,.123):vec3(.22,.26,.286);
     if(local.y>1.001+edge&&local.y<1.49+edge&&abs(local.x)<.285&&local.z>-.12+edge*.32)
        base=mix(vec3(.176,.234,.26),vec3(.53,.19,.081),step(.6,info.y));
     if(info.x==1.)base*=vec3(1.3,.61,.46);
   }
   vec3 albedo=color.a<0.?base*(.33+tex*1.55)*color.r:color.rgb*(.55+tex);
   vec3 N=normalize(n+vec3(dFdx(g),dFdy(g),0.)*.52);
   c=shade(albedo,N,normalize(eye),max(.05,color.a),.26+g*1.16);
   if(color.a<0.){
    float wet=smoothstep(.3,.6,g);
    float fresnel=pow(1.-min(1.,abs(dot(N,normalize(eye)))),3.);
    c+=fillCol*fresnel*(.16+.28*wet)+rimCol*.15*wet*max(N.x,0.);
    float v=length((local-vec3(0,1.285,-.205))*vec3(1.,.65,1.));
    float crack=(1.-smoothstep(.05,.21,g))*(.57+.43*sin(13.*local.y+27.*local.x));
    if(big>.5||info.x==4.||info.x>5.)c+=tint*((1.-smoothstep(.04,.42,v))*.75+crack*(1.55+.45*sin(time*4.+info.y*7.)));
    if(big>.5){
     vec2 chest=vec2(.5-local.x*1.18,.5+(local.y-1.252)*1.21);
     vec3 scales=texture2D(thorax,clamp(chest,.003,.997)).rgb;
     float f=(1.-smoothstep(.29,.422,abs(local.x)))*(1.-smoothstep(.27,.39,abs(local.y-1.265)))*smoothstep(.031,.15,-local.z);
     float glow=smoothstep(.17,.69,scales.r-scales.b);
     vec3 lava=scales*(.8+.34*max(n.y,0.)+.41*max(n.x,0.))*color.r;
     lava+=tint*glow*(.58+.31*sin(time*4.));
     c=mix(c,lava,f);
    }else if(color.a< -1.1){
     bool heavy=info.x==2.||info.x==6.;
     vec2 suitUV=vec2((heavy?.75:.25)-clamp(local.x*1.04,-.234,.234),clamp((local.y-.88)/.696,.005,.99));
     vec3 coat=texture2D(outfit,suitUV).rgb;
     coat*=.82+.24*info.y;
     vec3 sun=.79+.24*fillCol+.46*rimCol*max(n.x,0.);
     if(info.x==1.)coat*=vec3(1.27,.68,.59);
     c=mix(c,coat*sun*(.48+.52*color.r),smoothstep(-.11,.05,-local.z));
    }else if(color.a>-.85){
     // Differentiate exposed flesh from the darker, creased sleeves.
     vec3 skinTone=vec3(.58,.48,.411)*(.58+tex*1.76);
     vec2 sleeve=vec2(.31+.61*local.z+.13*local.x,.39+(local.y-1.4)*1.01+.24*abs(local.x)-.33*local.z);
     vec3 cloth=texture2D(outfit,clamp(sleeve,vec2(.15,.09),vec2(.433,.72))).rgb*(.85+tex*1.39);
     if(info.x==1.)cloth*=vec3(1.72,.79,.53);
     if(info.x==2.||info.x==6.)cloth*=vec3(.71,.88,1.);
     float torn=smoothstep(1.25,1.29,local.y+edge+g*.13);
     vec3 key=vec3(.56)+.29*fillCol+.62*max(0.,n.x)*rimCol+.21*n.y;
     c=mix(skinTone,cloth,torn)*key*color.r+rimCol*(.091*fresnel+.21*max(0.,dot(n,vec3(.53,.57,-.74))));

    }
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
export function makeCast(root,U,bin,heads){
 const models=[],parts=decode(bin),mat=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment})
 for(let k=0;k<2;k++)for(let lod=0;lod<3;lod++){
  let g=build(parts,k===1,lod,heads),m=new T.Mesh(g,mat)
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
   let lod=boss?(low?1:0):dist<(low?2.9:4.55)?0:dist<(low?6.3:10.1)?1:2
   const g=models[(big?3:0)+lod].geometry,j=g.instanceCount++,a=g.attributes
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

import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const cache=new Map(),V=T.Vector3,m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new V(),s=new V(),normal=new T.Matrix3()
const geo=(key,fn)=>{if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
const box=new T.BoxGeometry(),rgb=new T.Color()
export class Builder {
 constructor(fast=false){this.fast=fast;this.p=[];this.n=[];this.c=[];this.i=[];this.b=[];this.joint=0}
 add(g,x,y,z,w,h,d,c,rot,metal=.2){
  const l=this.p.length/3,a=g.attributes.position,n=g.attributes.normal
  if(rot?.isQuaternion)q.copy(rot);else q.setFromEuler(e.fromArray(rot||[0,0,0]))
  m.compose(p.set(x,y,z),q,s.set(w,h,d));normal.getNormalMatrix(m)
  rgb.set(c).convertLinearToSRGB()
  for(let j=0;j<a.count;j++){
   p.fromBufferAttribute(a,j).applyMatrix4(m);this.p.push(p.x,p.y,p.z)
   p.fromBufferAttribute(n,j).applyMatrix3(normal).normalize();this.n.push(p.x,p.y,p.z)
   this.c.push(rgb.r,rgb.g,rgb.b,metal);this.b.push(this.joint)
  }
  const rev=w*h*d<0,idx=g.index?.array
  for(let k=0;k<(idx?.length||a.count);k+=3){
   const A=l+(idx?idx[k]:k),B=l+(idx?idx[k+1]:k+1),C=l+(idx?idx[k+2]:k+2)
   this.i.push(A,rev?C:B,rev?B:C)
  }
  return this
 }
 box(x,y,z,w,h,d,c,r,b=0,t=.4){
  if(b&&!this.fast)return this.add(geo([w,h,d,b].join(),()=>new RoundedBoxGeometry(w,h,d,1,b)),x,y,z,1,1,1,c,r,t)
  return this.add(box,x,y,z,w,h,d,c,r,t)
 }
 orb(x,y,z,w,h,d,c,r,t=.2,k=10){
  if(this.fast)k=6
  return this.add(geo('o'+k,()=>new T.SphereGeometry(1,k,Math.max(4,Math.floor(k*.68)))),x,y,z,w,h,d,c,r,t)
 }
 bar(a,b,r,c,r2=r,t=.48,k=10){
  if(this.fast)k=Math.min(k,6)
  const A=new V(...a),B=new V(...b),L=A.distanceTo(B),mid=A.clone().lerp(B,.5)
  const Q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),B.sub(A).normalize())
  return this.add(geo('c'+k+'/'+r2/r,()=>new T.CylinderGeometry(r2/r,1,1,k)),...mid.toArray(),r,L,r,c,Q,t)
 }
 build(){
  const g=new T.BufferGeometry()
  for(const [key,arr,item] of [['position',this.p,3],['normal',this.n,3],['paint',this.c,4],['joint',this.b,1]])g.setAttribute(key,new T.Float32BufferAttribute(arr,item))
  g.setIndex(this.i)
  return g
 }
}
export const vec=(x,y,z)=>new V(x,y,z)
export const light=`
uniform vec3 fogCol, rimCol,fillCol;
uniform sampler2D skin;
uniform float time,flash,lite;
varying vec4 color;
varying vec3 point,nrm,local;
vec3 mist(vec3 c, float d){
 float f=1.-exp(-max(0.,d-3.)*.019);
 return mix(c,fogCol,f*f*(2.-f));
}
vec3 shade(vec3 albedo,vec3 n,vec3 eye,float metal,float grit){
 float rim=pow(1.-max(dot(n,eye),0.),3.);
 vec3 key=normalize(vec3(.58,.42,-.81));
 float sun=max(0.,dot(n,key));
 float edge=pow(max(0.,dot(n,normalize(key+eye))),14.+metal*52.);
 float sheen=pow(max(0.,dot(n,normalize(vec3(-.57,.72,.42)+eye))),16.);
 float bounce=max(0.,dot(n,vec3(-.65,.75,.12)));
 vec3 refl=reflect(-eye,n);
 vec3 env=mix(vec3(.022,.026,.03),fillCol*(.45+.25*refl.y),smoothstep(-.11,.15,refl.y));
 env+=rimCol*pow(max(dot(refl,key),0.),8.);
 return albedo*(vec3(.32,.355,.397)+fillCol*(.42*bounce+.22*n.y)+rimCol*(1.18*sun))
 +rimCol*(.91*edge+rim*(.14+.36*sun))*grit+fillCol*sheen*.22*grit+env*metal*(.38+rim)*grit;
}`
export function surface(U,display=false){
 return new T.ShaderMaterial({uniforms:U,vertexShader:`
 attribute vec4 paint;
 varying vec4 color;varying vec3 point,nrm,local;
 void main(){
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=M*instanceMatrix;
  #endif
  point=(M*vec4(position,1.)).xyz;local=position;nrm=mat3(M)*normal;color=paint;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`,fragmentShader:light+`
 uniform sampler2D asphalt,norm,metal,patina;
 void main(){
  vec3 n=normalize(nrm),v=cameraPosition-point;
  vec2 uv=(local.xy+vec2(.63,.86)*local.z);
  float g=texture2D(skin,uv*.78).r;
  float gr=texture2D(asphalt,uv*2.4).r;
  vec2 b=texture2D(norm,uv*1.76).xy-.5;
  n=normalize(n+vec3(b.x,b.y,b.x)*.27);
  vec3 wear=lite>.5?vec3(gr):texture2D(patina,uv*.89).rgb;
  float scr=smoothstep(.41,.63,gr)*smoothstep(.15,.37,g);
  float scuff=smoothstep(.28,.55,wear.g);
  if(color.a>.95&&color.a<1.)g=texture2D(metal,local.xz*.93).g;
  vec3 a=color.rgb*(.56+.8*g+.45*gr)+vec3(.22,.215,.196)*scr;
  a*=.78+.33*scuff;
  a+=vec3(.17,.166,.152)*smoothstep(.45,.74,wear.b)*scr;
  if(color.a>.95&&color.a<1.)a=vec3(.22,.25,.27)*(.15+g*2.45);
  // Fresnel response and a smaller, brighter lobe on exposed metal.
  float rough=clamp(.81-.37*color.a+.31*(scuff-.5),.24,.91);
  vec3 c=color.a>1.?color.rgb*1.32:shade(a,n,normalize(v),color.a,.32+.49*g+.42*scuff);
  if(color.a<=1.&&lite<.5){
   float facing=max(dot(n,normalize(v)),0.);
   float glint=max(dot(reflect(-normalize(v),n),vec3(-.71,.64,.29)),0.);
   c+=mix(vec3(.035),a,color.a)*(pow(1.-facing,4.)+pow(glint,8./(rough*rough)))*fillCol;
  }
  c*=mix(.42,1.,smoothstep(.008,.44,point.y));
  c+=flash*vec3(.22,.102,.032)*max(0.,1.-length(v)*.87)*max(0.,-n.z+.18);

  ${display?`float edge=pow(max(0.,1.-abs(dot(n,normalize(v)))),2.);
  c=c*1.33+a*.38+vec3(.24,.47,.74)*edge*.83;
  c+=vec3(.2,.45,.55)*max(0.,-n.y)*.23;
  `:''}
  gl_FragColor=vec4(mist(c,length(v)),1.);
 }`})
}

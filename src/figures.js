import * as T from 'three'
import {Builder} from './mesh.js'

// Both projections are attached to the same vertices through skinning.
export function figures(buffer){
 const view=new DataView(buffer)
 let offset=0
 function read(){
  const n=view.getUint32(offset,true),m=view.getUint32(offset+4,true)
  offset+=8
  const first=offset
  offset+=16*n
  const triangles=new Uint16Array(buffer,offset,m)
  offset+=m*2
  return b=>{
   const base=b.p.length/3
   for(let i=0;i<n;i++){
    const p=first+16*i
    for(let j=0;j<3;j++){
     b.p.push(view.getInt16(p+j*2,true)/10000)
     b.n.push(view.getInt8(p+6+j)/127)
     b.c.push(view.getUint16(p+10+j*2,true)/65535)
    }
    b.c.push(-2-view.getUint8(p+9)/255);b.b.push(b.joint)
   }
   for(const j of triangles)b.i.push(base+j)
  }
 }
 const guards=[read(),read()].map(add=>{const b=new Builder();add(b);return b.build()})
 return {guards,titan:[read(),read(),read()],infected:[read(),read(),read()]}
}
export function uniformMaterial(U,display=false){
 return new T.ShaderMaterial({uniforms:{...U,onStand:{value:+display}},vertexShader:`
  attribute vec4 paint;
  varying vec4 st;varying vec3 N,P;
  void main(){
   st=paint;N=mat3(instanceMatrix)*normal;
   P=(instanceMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,fragmentShader:`
  uniform vec3 fillCol,rimCol;
  uniform float flash,onStand;
  uniform sampler2D guard,patina;
  varying vec4 st;varying vec3 N,P;
  void main(){
   float projection=clamp(-st.w*2.-5.,-1.,1.);
   vec2 viewUV=vec2(projection>0.?1748./1774.-st.x:st.x,st.z);
   vec3 a=mix(texture2D(guard,st.yz).rgb,texture2D(guard,viewUV).rgb,abs(projection));
   vec3 n=normalize(N),v=normalize(cameraPosition-P);
   float hard=smoothstep(.025,.13,a.b-a.r);
   // Surface wear in model space. Sample the existing tiling texture.
   vec2 fabric=vec2(st.x+st.y*.43,st.z)*vec2(16.,11.);
   vec3 grain=texture2D(patina,fabric).rgb;
   a*=.87+dot(grain,vec3(.18,.14,.11));
   n=normalize(n+vec3(dFdx(grain.r),dFdy(grain.g),0.)*.37);
   float key=max(0.,dot(n,vec3(.66,.47,-.57)));
   float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
   float shine=pow(max(0.,dot(reflect(-v,n),vec3(-.47,.764,.426))),16.+25.*hard);
   vec3 c=a*(.73+fillCol*.33+rimCol*key*.89+max(n.y,0.)*.21)
      +edge*(rimCol*key*.29+fillCol*.094)+fillCol*shine*(.09+.26*hard);
   c+=vec3(.045,.43,.6)*smoothstep(.28,.52,a.g-a.r);
   c+=rimCol*flash*.35*key;
   c*=.61+.39*smoothstep(.0,.41,P.y);
   c+=onStand*(c*.25+.19*edge*fillCol);
   gl_FragColor=vec4(c,1.);
  }`})
}

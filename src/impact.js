import * as T from 'three'
import {vec} from './mesh.js'

// Short local effects. No post-process, camera impulse, or full-screen flash.
export function impacts(root,kit){
 const entries=[],chunks=[],M=new T.Matrix4(),color=new T.Color(),o=new T.Object3D()
 const fx=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 v;varying vec3 col;varying vec3 shape;
  void main(){
    vec4 p=viewMatrix*vec4(instanceMatrix[3].xyz,1.);
    p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    shape=instanceMatrix[2].xyz;
    v=2.*uv-1.;col=instanceColor;gl_Position=projectionMatrix*p;
  }`,fragmentShader:`
   varying vec2 v;varying vec3 col,shape;
   void main(){
    float a=shape.x,t=shape.y,r=length(v),h=atan(v.y,v.x)+shape.z;
    float f=1.-t;
    vec3 rgb=col;
    float k;
    if(a<.5){
     float sp=pow(.5+.5*cos(h*6.),6.)+.33*pow(.5+.5*sin(h*13.),9.);
     k=exp(-11.*r*r)*.43+1.-smoothstep(.01,.24+sp*.68,r/max(.1,f));
     k+=.37*exp(-abs(v.y)*59.-abs(v.x)*2.);
     rgb=mix(rgb,vec3(1.,.987,.89),1.-smoothstep(.004,.245,r));
    }else if(a<1.5){
     float q=pow(.5+.5*sin(h*11.+sin(h*7.)),3.);
     float radius=.15+.64*(1.-f*f);
     k=1.32*exp(-abs(r-radius)*42.)+.26*exp(-abs(r-radius)*9.);
     k+=pow(max(0.,1.-r),2.)*(1.+q);
    }else{
     float n=sin(h*7.+cos(3.*h+t*4.))*.061+.058*cos(h*13.-t*2.);
     float d=r+n;
     k=(1.-smoothstep(.08,.76,d))*(.54+.38*sin(h*5.+r*11.));
     k+=exp(-r*r*3.8)*.67;
     rgb=mix(rgb,vec3(1.,.87,.52),max(0.,.92-2.*d-t*1.4));
    }
    gl_FragColor=vec4(rgb,k*f*smoothstep(0.,.18,1.-r));
   }`
 }),58)
 fx.frustumCulled=false;fx.renderOrder=12;root.add(fx)
 const shards=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),104)
 const brass=new T.InstancedMesh(new T.CylinderGeometry(.76,1,1,8),new T.MeshBasicMaterial(),24)
 for(let m of [brass,shards]){m.frustumCulled=false;root.add(m)}
 const random=Math.random
 function add(p,w,h,col,type,len,vel=null){
  entries.push({p:p.clone(),w,h,col,type,len,vel,age:0,angle:random()*6.28})
 }
 function muzzle(p,gun,origin=null){
  const col=[0xff9315,0xff7814,0x39cbff,0xc56aff,0xffaa32,0xff4521,0x50ffcb][gun]
  const size=origin?[.338,.294,.365,.32,.422,.462,.281][gun]:.454
  add(p,size*(1+random()*.48),size,col,0,origin?.067:.083)
  if(origin&&(gun<2||gun===4)){
   const at=vec(-.108,.025,-.043).applyQuaternion(origin.quaternion).add(origin.position)
   chunks.push({p:at,v:vec(-1.49-random()*.8,.61+random()*.65,-.82*random()),t:0,size:.011,case:true,rot:random()*13,len:.71})
  }
 }
 function impact(p,col,size=1,ring=false){
  if(ring)add(p,size*1.86,size*1.86,col,1,.33)
  add(p,size,size,col,0,.122)
 }
 function blast(p,col,scale=1,crate=false){
  add(p,scale*5,scale*4,col,1,.397)
  for(let i=0;i<7;i++){
   let a=random()*6.283,size=(1.1+random()*1.17)*scale
   add(p,size,size,col,2,.22+random()*.33,vec(Math.cos(a)*1.8,1.+random()*3,Math.sin(a)*1.6).multiplyScalar(scale))
  }
  if(crate)for(let i=0;i<29;i++){
   let a=random()*6.283,size=.035+random()*.114,v=vec(Math.cos(a)*(1+random()*4),random()*5,Math.sin(a)*3)
   chunks.push({p:p.clone(),v,t:0,size,case:false,col:i%3?0x394655:col,rot:a,len:.41+random()*.55})
  }
 }
 function update(dt,low){
  fx.count=brass.count=shards.count=0
  for(let j=entries.length-1;j>=0;j--){
   let a=entries[j],t=a.age/a.len;a.age+=dt
   if(t>=1){entries.splice(j,1);continue}
   if(fx.count>=(low?26:58))continue
   if(a.vel)a.p.addScaledVector(a.vel,dt)
   let s=a.type===2?.5+t*.82:1
   M.makeScale(a.w*s,a.h*s,1);M.setPosition(a.p)
   M.elements[8]=a.type;M.elements[9]=t;M.elements[10]=a.angle
   fx.setMatrixAt(fx.count,M);fx.setColorAt(fx.count++,color.set(a.col))
  }
  for(let j=chunks.length-1;j>=0;j--){
   let a=chunks[j],t=a.t+=dt,m=a.case?brass:shards
   if(t>a.len){chunks.splice(j,1);continue}
   a.v.y-=dt*10.5;a.p.addScaledVector(a.v,dt)
   if(a.p.y<.06&&a.v.y<0){a.p.y=.06;a.v.y*=-.27;a.v.x*=.67}
   if(m.count>=m.instanceMatrix.count)continue
   o.position.copy(a.p);o.rotation.set(t*17+a.rot,24*t,14*t-a.rot)
   o.scale.set(a.size,a.size*(a.case?4.8:1.82),a.size*(a.case?1:.58)).multiplyScalar(Math.min(1,(a.len-t)*7));o.updateMatrix()
   m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,color.set(a.case?0xffc456:a.col).multiplyScalar(.72+.33*Math.sin(a.rot+14*t)))
  }
  for(let m of [fx,brass,shards]){m.visible=!!m.count;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 return {update,muzzle,impact,blast,clear(){entries.length=chunks.length=0}}
}

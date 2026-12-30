import * as T from 'three'
import {impacts} from './impact.js'
import {vec} from './mesh.js'
import {upgrades,colors,W,cap,gun} from './game.js'
export function effects(root,kit,hud,audio,pulse){
 const sparks=impacts(root,kit)
 const pickups=kit.flights
 let lastBuzz=-1,lastKill=-1,flash=0,items=[],id=0,soundTime=0,impact=vec()
 // Small additive, depth-tested quads instead of a fullscreen bloom pass.
 const flares=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 f;varying vec3 rgb;void main(){
   vec4 p=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   f=uv*2.-1.;rgb=instanceColor;gl_Position=projectionMatrix*p;
  }`,fragmentShader:`varying vec2 f;varying vec3 rgb;void main(){
    float q=dot(f,f);gl_FragColor=vec4(rgb,exp(-q*6.0)*.55+exp(-q*38.)*.41);
  }`}),42)
 const mat4=new T.Matrix4(),fc=new T.Color()
 flares.frustumCulled=false;flares.renderOrder=9;root.add(flares)
 function glow(x,y,z,w,h,tint,mult){
  if(flares.count===42)return
  mat4.makeScale(w,h,1);mat4.setPosition(x,y,z)
  flares.setMatrixAt(flares.count,mat4);flares.setColorAt(flares.count++,fc.set(tint).multiplyScalar(mult))
 }
 const max=380,o=new T.Object3D(),axis=vec(0,1,0),c=new T.Color()
 const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}),max)
 m.frustumCulled=false;m.renderOrder=10;root.add(m)
 const dustN=220,dustGeo=new T.BufferGeometry(),pos=new Float32Array(dustN*3)
 dustGeo.setAttribute('position',new T.BufferAttribute(pos,3))
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xff9222,size:.03,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 dust.frustumCulled=false;root.add(dust)
 const ray=(a,b,w,col,len=.087)=>items.push({a:a.clone(),b:b.clone(),w,col,life:len,len})
 function burst(x,y,z,n,col,s=1){
  for(let i=0;i<n;i++){
   let a=Math.random()*6.283,v=Math.random()*6*s,l=.11+Math.random()*.39
   items.push({a:vec(x,y,z),v:vec(Math.cos(a)*v,(-1+Math.random()*7)*s,Math.sin(a)*v),w:(.006+Math.random()*.031)*s,col,life:l,len:l})
  }
 }
 function handle(g,k,a){
  const say=hud.inform
  if(k==='shot'){
   flash=1.164
   const tint=[0xffd075,0xff9522,0x70f9ff,0xc193ff,0xffb346,0xff4314,0x38ffc4][g.gun],z=a.z+(a.kind?.93:a.scale*(a.shield>0?.735:a.type===5||a.type===3?.402:.31)),y=a.y+(a.type===5?.78:.17)*(Math.random()-.5)
   const hit=vec(a.x+(a.type===5?(Math.random()-.5)*1.07:0),y,z)
   impact.copy(hit)
   const tip=kit.muzzle
   sparks.muzzle(tip,g.gun,kit.main)
   sparks.impact(hit,tint,a.type===5?1.87:a.kind?1.35:1.05,g.gun===2||a.type===5&&id%5===0)
   if(g.gun===3){
    let prev=tip
    for(let i=1;i<=8;i++){
     const end=tip.clone().lerp(hit,i/8)
     if(i!==8){end.x+=Math.random()*.26-.13;end.y+=Math.random()*.29-.145}
     const edge={a:prev.clone(),b:end.clone(),w:.022,col:tint,life:.08,len:.08,fixed:true}
     items.push(edge);prev=end
    }
   }else if(g.gun===6){
    for(let j=0;j<2;j++)items.push({a:tip.clone(),b:hit.clone(),w:j?.022:.06+.022*g.heat,col:j?0xc2fffd:0x009e7c,life:.119,len:.119,fixed:true})
   }else if(g.gun===4){
    for(let i=0;i<8;i++)ray(tip,hit.clone().add(vec(Math.sin(i*3.87)*.62,Math.cos(i*1.71)*.44,0)),.016,tint,.081)
   }else if(g.gun===5){
    ray(tip,hit,.087,tint,.128);sparks.blast(hit,0xff7f16,1.02)
   }else ray(tip,hit,g.gun===2?.041:.016,tint,.069)
   if(g.time-lastBuzz>.107){pulse([.17,.21,.31,.23,.38,.44,.2][g.gun],g.gun===2?43:21);lastBuzz=g.time}
   if(a.kind||a.type===2||a.shield>0)audio.effect('hit',0,g.lane)
   for(let i=id%3;i<kit.allies.count;i+=3){sparks.muzzle(kit.origins[i],2);ray(kit.origins[i],hit.clone().add(vec(Math.random()*.36-.18,Math.random()*.31-.15,0)),.013,0x43dfff,.086)}
   burst(hit.x,y,z,a.type===5?14:8,tint,a.type===5?1.7:1);id++
   if(g.time-soundTime>.038){audio.effect('fire',g.gun,g.lane);soundTime=g.time}
  }else if(k==='resupply'){
   audio.effect('cargo',0,a.lane)
  }else if(k==='pellet'){
   ray(kit.muzzle,vec(a.x,a.y,a.z),.023,0xff812c,.096)
  }else if(k==='crack'){
   sparks.blast(vec(a.x,a.y,a.z+.42),0x81d9ff,.64,true);audio.effect('up',0,a.lane)
  }else if(k==='chain'){
   ray(vec(a.a.x,a.a.y,a.a.z),vec(a.b.x,a.b.y,a.b.z),.046,g.gun===3?0xc18aff:0x6ef5ff,.105)
  }else if(k==='shell'){
   ray(kit.turret,vec(a.x,a.y,a.z),.086,0xffaf4c,.154);burst(a.x,a.y,a.z,31,0xff9831,2)
   sparks.blast(vec(a.x,a.y,a.z+.36),0xff7d1e,1.4)
   sparks.muzzle(kit.turret,1);audio.effect('shell',0,a.lane);pulse(.46,83)
  }else if(k==='kill'){
   burst(a.x,a.y,a.z,a.type===4?46:11,a.type===4?0x89ff29:0xff672c,a.type===4?2:1)
   sparks.impact(vec(a.x,a.y,a.z+.23),a.type===4?0x6aff28:0xff7328,1.7,true)
   if(g.time-lastKill>.083){audio.effect('kill',a.type,a.lane);lastKill=g.time}
   if(a.type===4){sparks.blast(vec(a.x,a.y,a.z),0x84ff14,1.32);audio.effect('burst',0,a.lane)}
  }else if(k==='reward'){
   const [name,j]=upgrades[a.kind]
   burst(a.x,1.12,a.z,43,colors[j],1.43)
   const squad=a.gain>0,unit=a.kind==='tank'
   if(a.kind==='emp'){
    for(let i=0;i<6;i++){
     let p=vec((i%3-1)*W,.64,-9-(i%2)*5)
     ray(p.clone().add(vec(3,18,4)),p,.193,0xff9253,.263);sparks.blast(p,0xff6515,1.14)
    }
    audio.effect('burst')
   }
   const mark=squad?'増援 ＋'+a.gain+'　計'+g.team+'人':unit?'戦車　Lv.'+g.tank:name
   const from=vec(a.slot?.x??a.x,(a.slot?.y||0)+2.62,a.slot?.z??a.z)
   pickups.push({start:g.time,kind:a.kind,lane:a.lane,weapon:gun[a.kind],previous:a.previous??0,
    t:0,angle:a.slot?.a||0,turn:a.turn||0,head:from.clone(),from,mark,col:colors[j],squad,first:g.team-1-a.gain,n:a.gain,unit})
   sparks.impact(vec(a.x,2.57,a.z),colors[j],2.4,true)
   sparks.blast(vec(a.x,.97,a.z+.48),colors[j],1.2,true)
   audio.effect('swoop',0,a.lane);pulse(.18,32)
  }else if(k==='damage'){say(g,'被弾   −'+a,'#ff7349');pulse(.58,130);audio.effect('damage')}
  else if(k==='move'){audio.effect('move',0,a);pulse(.18,42)}
  else if(k==='roar')audio.effect(k)
  else if(k==='slam'){burst(a*W,0,-3.5,72,0xff6926,2.24);sparks.blast(vec(a*W,.35,-3.5),0xff4e0f,1.41);audio.effect('slam',0,a)}
  else if(k==='warn')audio.effect(k)
  else if(k==='dodge'){say(g,'回避成功　超連射');audio.effect('up')}
  else if(k==='finish'||k==='lost'){pulse(.26,100);audio.effect(k)}
  else if(k==='fall'){burst(a.x,a.y,a.z,138,0xffab3a,3);sparks.blast(vec(a.x,a.y,a.z+.81),0xff7527,3.7);audio.effect('shell')}
 }
 function update(dt,g,light,pos){
  kit.charge(0)
  flares.count=0
  for(const r of pickups){
   const age=g.time-r.start,t=r.t=cap(age/.54,0,1)
   // Keep the arc low and to the side of the face, even if the player steps.
   const side=r.lane||1,bend=Math.sin(t*Math.PI)
   const to=vec(pos.x+.31,pos.y-.34,pos.z-.94)
   const last=r.head.clone(),p=r.head.copy(r.from).lerp(to,t*(1.28-.28*t))
   p.x+=side*bend*.14;p.y+=bend*.48
   if(!r.shown&&dt>0){
    if(t>0){
     const width=.103*(1-.68*t)
     for(let i=0;i<(light?1:3);i++){
      const offset=vec((i-1)*width*2,(i-1)*width*3,0)
      items.push({a:last.clone().add(offset),b:p.clone().add(offset),w:width*(i===1?1:.47),col:r.col,life:.209,len:.209,fixed:true})
     }
    }
    glow(p.x,p.y,p.z,3.4-3.1*t,2.9-2.6*t,r.col,.75)
    if(t>=1){
     r.shown=true
     hud.inform(g,'獲得　'+r.mark,r.col,1.08)
     sparks.impact(to,r.col,.36,true)
     for(let j=0;j<18;j++){
      let a=j*.349066,x=.59*Math.cos(a),y=.24*Math.sin(a)
      ray(to.clone().add(vec(x*.18,y*.18,0)),to.clone().add(vec(x,y,-.18)),.009,r.col,.135)
     }
     if(r.squad)for(let j=r.first;j<r.first+r.n;j++){
      const q=kit.origins[j];if(q)sparks.impact(q,r.col,1.16,true)
     }
     if(r.unit)sparks.impact(kit.turret,r.col,2.85,true)
     audio.effect('up',r.squad?1:r.unit?2:r.weapon?3:0,0);pulse(.54,84)
    }
   }
   if(r.shown){
    kit.charge(1-(age-.54)/.39,r.col)
    const strength=cap(1-(age-.54)/.23,0,1)
    if(strength)glow(to.x,to.y,to.z,1.42,.137,r.col,strength)
   }
  }
  while(pickups.length&&g.time-pickups[0].start>.94)pickups.shift()
  sparks.update(dt,light)
  flash=Math.max(0,flash-dt*12)
  let count=0
  const add=(p,dir,l,w,col,f)=>{
   if(count>=max)return
   o.position.copy(p);o.quaternion.setFromUnitVectors(axis,dir.normalize());o.scale.set(w,l,w);o.updateMatrix()
   m.setMatrixAt(count,o.matrix);m.setColorAt(count++,c.set(col).multiplyScalar(f))
  }
  const hot=[0xff7026,0xc648ff,0x36caff,0xff4814][g.theme]
  if(!g.place||g.place>=4)for(let s of [-1,1]){
   for(let i=0;i<4;i++){
    glow(6.15*s,6.84,-12.15*i,.0+2.56,1.15,g.theme===1?0xff3077:0xffc493,.55)
    glow(7.63*s,1.52,-12.15*i,1.16,1.16,0xff3318,.56)
   }
  }
  if(!light)for(const u of g.units){
   if(u.hp<=0)continue
   if(u.type===5||u.type===3){
    glow(u.x,u.scale*1.29,u.z+u.scale*.48,u.scale*.91,u.scale*1.12,u.type===5?hot:0xff5926,.55)
   }else if(u.z>-14){
    glow(u.x,u.scale*1.67,u.z+.59,.45,.17,u.type===4?0x81ff23:0xff3612,.39)
   }
  }
  if(flash>.03){
   let p=kit.muzzle
   const tint=[0xffb048,0xff7821,0x39f7ff,0xba5aff,0xff9831,0xff4916,0x38ffb9][g.gun]
   glow(p.x,p.y,p.z+.02,.52,.48,tint,flash*.72)
   glow(impact.x,impact.y,impact.z+.13,1.26,1.12,tint,flash*1.49)
  }
  flares.instanceMatrix.needsUpdate=true;if(flares.instanceColor)flares.instanceColor.needsUpdate=true
  if(flash>.08)add(kit.muzzle,vec(0,0,-1),.132,.056*flash,0xffbd43,1.64)
  for(const a of items){
   a.life-=dt
   if(a.life<0)continue
   const f=a.life/a.len
   if(a.fixed){
    const d=a.b.clone().sub(a.a)
    add(a.a.clone().lerp(a.b,.5),d,d.length(),a.w,a.col,f*1.6)
   }else if(a.v){
    a.a.addScaledVector(a.v,dt);a.v.y-=11*dt
    if(a.a.y>0)add(a.a,a.v.clone(),a.w*4.8,a.w*.76,a.col,f*1.68)
   }else{
    let dir=a.b.clone().sub(a.a),p=a.a.clone().lerp(a.b,.16+.68*(1-f))
    add(p,dir,dir.length()*.36,a.w,a.col,.95*f+.12)
   }
  }
  items=items.filter(a=>a.life>0).slice(-max)
  m.count=count;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
  dust.material.color.set([0xff7624,0x79aeff,0xccedff,0xff600c][g.theme])
  let snow=g.theme===2
  for(let i=0;i<dustN;i++){
   pos[3*i]=Math.sin(i*1.51)*10+Math.sin(i+g.time*.61)
   pos[3*i+1]=((i*2.587+g.time*(snow?-1.25:.69)+1024)%10+10)%10
   pos[3*i+2]=-2.2-(i*9.396)%21
  }
  dustGeo.attributes.position.needsUpdate=true;dustGeo.setDrawRange(0,light?66:dustN)
  return flash
 }
 return {handle,update,clear(){items=[];pickups.length=0;sparks.clear();lastBuzz=lastKill=soundTime=-1;flash=0}}
}

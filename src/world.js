import * as T from 'three'
import {Builder,surface,vec} from './mesh.js'
import {district} from './city.js'
import {random,W,themes} from './game.js'
const environment=`
 uniform sampler2D panorama;
 uniform vec3 fogCol,rimCol,fillCol;
 uniform float site, time, city, lite;
 vec3 sky(vec3 dir){
  dir=normalize(dir);
  float x=atan(dir.x,-dir.z)/3.35+.49;
  float y=asin(clamp(dir.y,-1.,1.))*.86+(site==0.?.199:site==2.?.244:.28);
  vec2 uv=vec2(1.-abs(mod(x,2.)-1.),clamp(y,.009,.989));
  if(site>0.)uv.y=(uv.y+3.-site)/3.;
  vec3 v=texture2D(panorama,uv).rgb;
  if(city==1.||city==3.){
   vec3 dusk=mix(vec3(.011,.021,.043),vec3(.114,.18,.262),exp(-max(dir.y,0.)*4.));
   return dusk+vec3(.56,.72,.91)*v.g*(city==3.?.058:.13);
  }
  v=mix(v,fillCol*.17,smoothstep(.90,1.34,y));
  return mix(v,fogCol*.24,smoothstep(.002,.51,-y));
 }
`
const pv=`varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`
const road=environment+`
 uniform sampler2D asphalt,norm;
 float zebra(vec2 p,float span){
  float w=min(.24,fwidth(p.y)*.79+.018);
  float band=1.-smoothstep(.238-w,.238+w,abs(fract(p.y*.74)-.5));
  return band*(1.-smoothstep(3.92,3.99,abs(p.x)))*(1.-step(span,abs(p.y)));
 }
 uniform float lane,alert,second,mark,flash,shock;
 varying vec3 v;
 void main(){
  vec3 eye=cameraPosition-v;float d=length(eye);eye/=d;
  vec2 uv=v.xz*.115;
  vec3 alb=texture2D(asphalt,uv).rgb;
  vec3 nn=texture2D(norm,uv).rgb*2.-1.;
  float h=lite>.5?alb.r:texture2D(asphalt,uv*.27).r;
  float puddle=smoothstep(.31,.47,h);
  vec3 n=normalize(vec3(nn.x*.28,1.,nn.y*.28)*(1.-puddle*.8)+vec3(0,puddle,0));
  vec3 ref=reflect(-eye,n);
  vec3 env=sky(ref);
  float x=abs(v.x),edge=min(abs(x-2.275),abs(x-6.825));
  float cell=clamp(floor(v.x/4.55+.5),-1.,1.);
  float selected=1.-step(.1,abs(cell-lane));
  float warn=1.-step(.1,min(abs(cell-alert),abs(cell-second)));
  float t=1.-step(.1,abs(cell-mark));
  vec3 neon=mix(vec3(.07,.91,1.),vec3(1.,.12,.038),warn);
  float dash=step(.29,fract(v.z/3.1));
  float paint=max((1.-smoothstep(.045,.074,edge))*dash,1.-smoothstep(.019,.033,abs(edge-.15)));
  float wear=smoothstep(.14,.33,alb.r);
  vec3 color=alb*vec3(.405,.5,.574)*(.46+.64*max(0.,n.y))*(1.-.44*puddle);
  color+=paint*wear*mix(vec3(.61,.53,.44),vec3(.96,.56,.16),step(6.,x));
  float spec=1.-abs(eye.y);spec=spec*spec*spec;
  color+=env*(.1+spec*.36+puddle*.27)*(.45+1.65*alb.r);
  color+=rimCol*pow(max(0.,dot(normalize(vec3(.31,.19,-1.)),ref)),110.)*.6;
  if(city==1.||city==3.){
   float a=ref.x+nn.x*.12;
   vec3 glint=mix(vec3(.94,.61,.32),vec3(.37,.58,.77),smoothstep(-.46,.55,cos(a*27.)));
   color=color*.86+glint*(.13+puddle*.51)*(.37+nn.y*.43+alb.r)*(.56+.44*sin(a*82.));
  }
  if(city==1.){
   vec2 p=v.xz+vec2(0.,23.);
   mat2 R=mat2(.755,-.656,.656,.755);
   vec2 u=R*p;
   float stripes=max(zebra(p,15.),max(zebra(vec2(abs(u.x)-18.,u.y),12.),zebra(vec2(abs(u.y)-18.,u.x),12.)));
   color+=stripes*(.084+.43*wear)*vec3(.7,.83,.94);
  }
  if(city==2.){
   vec2 p=fract(v.xz*vec2(.68,1.13));
   float mortar=step(.025,min(p.x,p.y));
   color=mix(color,vec3(.53,.435,.37)*(.58+.41*mortar)+alb*.43+env*.12,smoothstep(6.6,7.01,x));
  }
  if(city==3.){
   color*=vec3(.71,.87,.96);
   color+=vec3(.98,.482,.13)*exp(-abs(edge-.439)*13.)*.49;
   color*=1.-.35*step(.962,fract(v.z*1.19));
   edge=abs(edge-.455);
  }
  if(city==0.||city>=4.)color*=1.-.44*smoothstep(6.66,8.,x);
  if(x<6.935&&v.z< -1.45&&v.z> -24.){
   float aug=exp(-edge*4.1)*.58+exp(-edge*33.)*2.;
   color+=neon*aug*max(selected,warn)*(.18+alb.r);
   float a=abs(v.x-cell*4.55);
   float line=abs(fract((v.z-.53*a)/3.8)-.5);
   color+=neon*(1.-smoothstep(.026,.047,line))*(1.-smoothstep(.8,1.,a))*(selected*.47+warn*.85)*wear;
   if(warn>.1)color+=vec3(1.,.69,.22)*1.65*exp(-abs(v.z+2.85+9.*shock)*3.4);
   if(warn>.1)color+=neon*(.24+.21*abs(sin(time*5.)))*(.65+.45*step(.53,fract(v.z*.65+v.x*.55)));
   color+=vec3(1.,.17,.035)*t*exp(-edge*2.3)*.35;
  }
  color+=rimCol*flash*max(0.,1.-d*.22)*.34;
  color=mix(color,fogCol,city<4.?1.-exp(-.0078*d):1.-exp(-.00042*d*d));
  gl_FragColor=vec4(color,1.);
 }`
function bridge(site,place){
 const old=place>=4,b=new Builder(!old),r=random(144+site)
 const concrete=site===2?0xb7bec5:0x747d7e,iron=[0x613633,0x334456,0x46515b,0x4c3e39][site],dark=0x222932,steel=0x84919a
 if(old||!place)for(let s of [-1,1]){
  const X=s*8.25
  if(site===1){
    // A parallel illuminated expressway, vertical signs and rooftop beacons.
    b.box(s*20,4.25,-9,6,1.1,111,dark)
    for(let i=-3;i<9;i++){
     const x=s*(25+r()*14),z=-i*7,y=r()*31
     b.box(s*20,0,z,2,10,1.5,concrete)
     b.box(x,y*.5-8,z,6.8,y+16,5.9,0x1c1e35)
     b.box(x-s*3.42,y-6,z,.03,11,.4,i%2?0xff2199:0x347fff,null,0,2)
     for(let j=0;j<12;j++){
      b.box(x-s*3.427,y-1.1*j,z,.032,.136,3+r()*2,0x45aaff,null,0,j%3===0?2:.45)
      b.box(x,y-1.1*j,z+2.97,5,.147,.025,j%3?0xf835ad:0x7098f3,null,0,2)
     }
     b.box(s*16.97,4.6,z,.152,.132,6.87,i%2?0x139fff:0xff1ecb,null,0,2)
    }
    b.box(s*8.28,1.24,-17,.111,.074,74,0x19bff7,null,0,2)
  }
  if(site===2||site===3){
   for(let i=0;i<43;i++){
    const x=s*(15+r()*19),z=17-i*2.1,y=(site===2?8:4)+r()*(i%5?7:17)
    b.bar([x,-15,z],[x+s*4,y-11,z-3],5.4,site===2?0x566777:0x3c3030,3.86,.06,6)
    b.bar([x+s*4,y-11.2,z-3],[x+s*4,y-9,z-3],3.96,site===2?0xd6ecff:0x462b25,1.5,.11,6)
   }
   if(site===2)for(let i=0;i<39;i++){
    b.orb(s*(7.5+r()*.53),.113,-i*1.36,.4+r()*.55,r()*.34+.09,1.57,0xf2fbff,null,.04,7)
   }else for(let i=-1;i<7;i++){
    const x=s*(12+3*r()),z=-i*8.4
    b.bar([x,-7,z],[x,10,z],1.21,iron,.96,.33,10)
    for(let h=2;h<11;h+=3)b.bar([x,h,z],[x,h+.35,z],1.092,h===8?0xff4712:dark,1.086,h===8?2:.33,10)
    b.bar([x,10,z],[x,10.38,z],1.14,dark,1.14)
    b.bar([x,10.38,z],[x,10.65,z],.97,0xff6a14,.9,2)
   }
  }
  b.box(X,-.56,-18,1.3,1.15,152,dark)
  b.box(X,.07,-18,.99,.16,152,concrete)
  for(let i=-5;i<15;i++){
   let z=-i*4.05
   b.box(X,.421,z,.55,.79,4,concrete,null,.07,.04)
   b.box(X-s*.1,.16,z,.63,.32,4,concrete)
   b.box(X,.994,z,.12,.35,.14,dark)
   b.box(X,.912,z,.175,.136,4.07,steel)
   b.box(X,1.15,z,.128,.095,4.07,steel)
   b.box(X-s*.289,.63,z,.055,.096,.31,0xff8228,null,0,2)
   b.box(X-s*.42,.21,z,.019,.176,3.9,0x25282b)
   for(let j=-3;j<4;j++)b.box(X-s*.433,.212,z+j*.54,.018,.172,.205,0xe69a31,[.49,0,0])
   let y=1.57+.011*(z-2)**2
   if(old&&site%2===0){
    const h=1.57+.011*(z-6.05)**2
    b.bar([X,y,z],[X,h,z-4.05],.158,iron,.158,.64,9)
    b.bar([X,.69,z],[X,y,z],.052,dark,.052,.57,6)
    b.bar([X,y-.15,z],[X,y+.15,z],.204,steel)
   }
   if(i%3===0){
    let x=X-s*.56
    b.bar([x,.0,z],[x,6.51,z],.088,dark,.048)
    b.bar([x,6.51,z],[x-s*1.3,6.94,z],.064,dark,.043)
    b.box(x-s*1.54,6.934,z,.98,.112,.33,dark,[0,0,s*.02])
    b.box(x-s*1.54,6.87,z,.86,.037,.27,site===1?0xff3377:0xffdeb8,null,0,2)
    b.bar([x,.03,z],[x,1.38,z],.123,steel)
    b.box(x,1.52,z,.175,.19,.175,0xff4928,null,0,2)
   }
  }
  if(old)for(let z of [-43,29]){
   let x=s*8.72
   b.box(x,12,z,2.38,31,3.66,iron,null,.23)
   b.box(x,12,z+1.78,1.65,30,.22,dark)
   for(let side of [-1,1])b.box(x+side*.92,13,z+1.89,.12,26,.21,steel)
   for(let i=0;i<9;i++)b.box(x,1+3*i,z+.02,2.49,.25,3.84,dark)
   b.bar([x,27,z],[x,29.5,z],.085,dark)
   b.bar([x,29.26,z],[x,29.55,z],.176,0xff2706,.176,2)
   b.box(s*6.68,21,z,1.2,6,2.6,iron,[0,0,s*.78])
   if(s===1)b.box(0,23.7,z,18,2.28,3.51,iron,null,.18)
   if(site%2)for(let i=0;i<12;i++)b.bar([x,22-i*.5,z],[s*8.7,.1,z+4+i*3.4],.09,steel)
  }
  for(let i=0;i<5;i++){
   const z=-8-i*6.9+r()*3,x=s*(7.2+r()*.25)
   b.box(x,.413,z,.574,.797,1.78,concrete,null,.044,.03)
   b.box(x-s*.26,.592,z,.065,.125,1.7,0xef7737)
   for(let j=0;j<4;j++)b.box(x-s*.297,.589,z-.5+.32*j,.027,.122,.144,dark,[.51,0,0])
   if(i%2)b.bar([x,0,z],[x,.79,z],.28,0xa44924)
  }
  for(let i=0;i<143;i++){
   const x=s*(5.9+r()*2.1),y=r()**3*.16,z=3-r()*47
   b.box(x,y*.3,z,.024+r()*.15,.025+y,.11+r()*.25,r()<.17?0x9e643a:dark,[r(),r(),r()])
  }
 }
 if(old)for(let z of [-36,23]){
  for(let x of [-6.8,6.8])b.box(x,4,z,.31,8,.41,steel)
  b.box(0,7.94,z,14,.2,.34,dark)
  b.box(0,8.87,z,14,.17,.39,dark)
  for(let i=-7;i<7;i++)b.box(i+.5,8.41,z,1.32,.115,.18,dark,[0,0,i%2?.72:-.72])
  for(let x of [-4.55,0,4.55]){
   b.box(x,7.95,z+.24,1.67,.51,.31,dark)
   b.box(x,7.95,z+.41,1.3,.124,.052,0xff493a,null,0,2)
  }
 }
 // Anchored toe plates and raised parapets. The scenery never scrolls with the game.
 b.box(0,.003,2,15,.064,6.38,dark,null,0,.99)
 for(let x of [-1.32,1.32]){
  b.box(x,.194,-.61,.19,.38,2.18,iron,null,.034)
  b.box(x,.388,-.61,.055,.019,1.99,0x48eaff,null,0,2)
 }
 for(let j of [-1,1]){
  for(let i of [-1,0,1])b.box(i*.78,.047,j*.8,.716,.02,.025,0x6a7988)
  for(let z of [-1.1,.84,2.18])for(let x of [1.49,2.32,3.15,3.98])b.box(j*x,.041,z,.78,.011,.05,0xb48631)
 }
 b.box(0,.44,4.97,15,1.46,.39,concrete)
 return b.build()
}
export function world(root,tex){
 const U={};for(const [k,v] of Object.entries({outfit:tex.outfit,guard:tex.guard,titan:tex.titan,infected:tex.infected,thorax:tex.core,canal:tex.canal,station:tex.station,metal:tex.metal,patina:tex.patina,skin:tex.hide,asphalt:tex.diff,norm:tex.nor_gl,panorama:tex.bay,shock:0,time:0,lane:0,mark:0,flash:0,freeze:0,alert:-2,second:9,site:0,city:-1,lite:0,core:vec(1,.32,.025),fogCol:vec(.85,.55,.34),rimCol:vec(1,.63,.34),fillCol:vec(.51,.75,1)}))U[k]={value:v}
 const mat=surface(U)
 const skybox=new T.Mesh(new T.SphereGeometry(490,44,24),new T.ShaderMaterial({uniforms:U,vertexShader:pv,fragmentShader:environment+`
 varying vec3 v;
 void main(){gl_FragColor=vec4(sky(v-cameraPosition),1.);}`,side:T.BackSide,depthWrite:false}))
 skybox.renderOrder=4
 // The canal has real openings for the water. No per-fragment discard
 // in the shared road shader, so the other stages can still use early depth.
 const flat=new T.PlaneGeometry(1,1),piers=new T.BufferGeometry()
 const verts=[],faces=[]
 function rect(x,z,w,d){
  const k=verts.length/3
  for(const a of [-1,1])for(const side of [-1,1])verts.push(x+side*w/2,-z+a*d/2,0)
  faces.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 rect(0,24,15,52.8)
 for(const x of [-W,0,W])rect(x,-23.2,3.732,41.6)
 piers.setAttribute('position',new T.Float32BufferAttribute(verts,3));piers.setIndex(faces)
 const plane=new T.Mesh(flat,new T.ShaderMaterial({uniforms:U,vertexShader:pv,fragmentShader:road}))
 plane.rotation.x=-Math.PI/2;plane.position.z=-32
 const structure=new T.Mesh(new T.BufferGeometry(),mat)
 const city=district(root,tex,U)
 root.add(skybox,plane,structure)
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}
 `,fragmentShader:`varying vec2 st;void main(){float r=length(st-.5)*2.;gl_FragColor=vec4(.008,.019,.027,.94*pow(max(0.,1.-r*r),2.));}`}),132)
 shadows.frustumCulled=false;root.add(shadows)
 const o=new T.Object3D()
 function shadow(x,z,w,d,angle=.0){
  o.rotation.set(-Math.PI/2,0,angle);o.position.set(x,.012,z);o.scale.set(w,d,1);o.updateMatrix()
  shadows.setMatrixAt(shadows.count++,o.matrix)
 }
 function stage(place){
  if(U.city.value===place)return
  const i=themes[place]
  U.city.value=place
  structure.geometry.dispose();structure.geometry=bridge(i,place)
  plane.geometry=place===3?piers:flat
  plane.position.z=place===3?0:-32
  plane.scale.set([25,160,196,1][place]||17.5,place===3?1:place===0?348:place<4?236:174,1)
  city.build(place)
  U.site.value=i;U.panorama.value=i?tex.worlds:tex.bay
  U.core.value.fromArray([[1,.26,.016],[.72,.14,1],[.044,.81,1],[1,.08,.028]][i])
  U.fogCol.value.fromArray([[.77,.506,.325],[.224,.198,.426],[.674,.766,.86],[.55,.25,.154]][i])
  U.rimCol.value.fromArray([[1,.58,.257],[.942,.259,.668],[.99,.855,.754],[1,.248,.08]][i])
  if(place===2)U.fogCol.value.set(.75,.583,.505)
  if(place===1||place===3){
   U.fogCol.value.set(.142,.19,.243)
   U.rimCol.value.set(.914,.574,.312)
  }
  U.fillCol.value.fromArray([[.535,.776,.986],[.42,.716,.94],[.664,.85,1],[.631,.65,.78]][i])
 }
 function update(g,flash,low){
  U.lite.value=+low;city.detail(low)
  U.lane.value=g.lane;U.shock.value=g.warning?.left??0;U.time.value=g.time;U.mark.value=g.threat;U.second.value=g.warning?.other??9;U.alert.value=g.warning?.lane??-2;U.freeze.value=+(g.frozen>0);U.flash.value=flash
  shadows.count=0
  if(g.place===2)for(const s of [-1,1])for(let j=0;j<10;j++)shadow(s*(16+4.77*j),-16-j*6.18,12,7,.4)
  for(const u of g.units){
   const k=u.scale*(u.type===5?.69:1)
   shadow(u.x,u.z,k*1.93,k*1.34)
   shadow(u.x-k*.59,u.z+k*.96,1.05*k,4.6*k,-.54)
  }
  for(const c of g.crates)if(c.hp)shadow(c.x,c.z,5.2,3.7)
  shadows.instanceMatrix.needsUpdate=true
 }
 return {U,mat,update,stage,shadow}
}

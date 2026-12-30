import * as T from 'three'
import {Builder} from './mesh.js'
import {random} from './game.js'
import {fixtures,frontage,shopAtlas} from './signs.js'

// PLATEAU data is baked in game coordinates. Landmark vertices are in 5 cm
// units. Other buildings use 10 cm roof outlines with a base and top height.
function cityBlocks([landmarks,blocks],place){
 const p=[],id=[],faces=[]
 function vertex(x,y,z,k){p.push(x,y,z);id.push(k)}
 for(const [verts,index] of landmarks){
  const base=id.length
  for(let i=0;i<verts.length;i+=3)vertex(verts[i]*.05,verts[i+1]*.05,verts[i+2]*.05,place===0?-2:place===2?-1:.72)
  for(const i of index)faces.push(base+i)
 }
 const r=random(3081)
 let low=faces.length
 // Append optional distant buildings last, so a lower draw range drops them.
 for(const far of [false,true]){
  for(const b of blocks){
   if((Math.hypot(b[2],b[3])>(place?1170:2800))!==far)continue
   const base=id.length,n=(b.length-2)/2,k=r()
   for(let i=0;i<n;i++){
    for(let j=0;j<2;j++)vertex(b[2+i*2]*.1,b[j]*.1,b[3+i*2]*.1,k)
    const a=base+2*i,c=base+2*((i+1)%n)
    faces.push(a,a+1,c+1,a,c+1,c)
    if(i>1)faces.push(base+1,a+1,a-1)
   }
  }
  if(!far)low=faces.length
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('kind',new T.Float32BufferAttribute(id,1))
 geo.setIndex(faces);geo.userData.low=low
 return geo
}
const blocksVS=`
 attribute float kind;varying vec3 P;varying float k;
 void main(){P=position;k=kind;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`
const blocksFS=`
 varying vec3 P;varying float k;uniform sampler2D station;uniform float city,site,lite;uniform vec3 fillCol,rimCol,fogCol;
 float rand(vec2 id){vec3 q=fract(id.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));
  float d=distance(P,cameraPosition),sun=max(0.,dot(n,vec3(.75,.54,.38)));
  vec3 c;
  float along=abs(n.x)>abs(n.z)?P.z:P.x;
  if(k< -1.5){
   float line=step(.94,fract(P.y*.47));
   c=vec3(.36,.42,.5)+rimCol*(sun*.67+.44*max(n.y,0.))-.064*line;
   c+=.47*vec3(.95,.62,.31)*exp(-.002*P.y*P.y);
  }else if(k<0.){
   // The three storeys and roof are shaded separately on the station mesh.
   float h=P.y;
   c=texture2D(station,vec2(along/23.2,clamp(h/15.53,.003,.997))).rgb;
   c*=.78+.37*sun+.13*max(.0,cos(along*1.13));
   if(h>15.54||abs(n.y)>.39)c=vec3(.103,.137,.164)+.042*step(.822,fract(along*1.68))+.118*max(n.y,0.);
   if(abs(h-15.4)<.24||abs(h-16.)<.17||abs(h-22.)<.18)c=vec3(.85,.73,.63);
  }else{
   bool night=site==1.;
   vec2 a=vec2(along/(1.74+.5*k),(P.y+k*3.)/(city==0.?1.18:3.45));
   vec2 v=abs(fract(a)-.5),cell=floor(a);
   float pane=rand(cell+k),strip=rand(vec2(cell.y,k));
   float frame=step(.442,v.x)+step(.34,v.y);
   float high=smoothstep(2.,58.,P.y);
   vec3 glass=mix(vec3(.036,.055,.085),fillCol*(.29+.37*high),.28+sun*.4);
   glass+=rimCol*sun*sun*(night?.11:.36)*(.56+.41*k);
   c=glass*(.75+strip*.23+.15*pane);
   vec3 room=mix(vec3(1.,.655,.32),vec3(.48,.86,1.),step(.65,strip));
   c+=room*(.14+.51*pane)*step(.78,rand(vec2(floor(cell.x*.5),cell.y)+k))*(night?1.:.58);
   if(frame>.5)c=mix(vec3(.07,.083,.105),fillCol*.41,k*.66)+.21*sun*rimCol;
   if(v.y>.46)c*=.53;
   if(n.y>.62)c=fillCol*.24;
   if(night)c+=vec3(.26,.025,.11)*exp(-.12*abs(P.y-6.));
  }
  if(site==1.)c=mix(c,vec3(.033,.052,.081),.47);
  float f=city==0.?(k<0.?.00091:.0021):city==2.?.00174:.0042;
  gl_FragColor=vec4(mix(c,fogCol,1.-exp(-d*f)),1.);
 }`
const dark=0x1a2533,steel=0x8da3ac,amber=0xffad54,white=0xffefd0,red=0xff3c19
function span(b,sign){
 for(const s of [-1,1]){
  const x=14.55*s
  for(const side of [-1,1])b.box(x+side*1.89,29,-122.77,.29,67,.48,white)
  b.box(x,29,-123.29,4,67,.98,0xc3cbd4)
  for(let j=0;j<11;j++)b.box(x,3+j*5.82,-122.69,3.82,.13,.21,steel)
  b.box(x,64.9,-125,5,2.91,6,0xd6d9dd)
  b.box(x-2.43*s,55.89,-123,3.2,7.6,4,0xc3cbd4,[0,0,-s*.73])
  for(let j=0;j<23;j++){
   const z=50-8*j,top=7.7+55*((z-157)/283)**2
   b.bar([x,0,z],[x,top,z],.082,steel,.082,.37,4)
   b.box(x,top,z,.64,.63,.77,white,null,0,2)
   b.box(s*12,1,z,.16,2,.22,steel)
   b.box(s*12,1.92,z,.14,.14,8.1,steel)
   b.box(s*12,.36,z,.21,.67,8.1,dark)
  }
  for(let i=0;i<8;i++){
   const col=[0xff4b26,0xff852d,0xffde58,0x91fc72,0x43ffd2,0x42cfff,0x607cff,0xc782ff][i]
   b.box(s*14.4,4+i*7.5,-122.18,.63,7.45,.32,col,null,0,2)
  }
  b.box(s*14.4,65.2,-126,1.06,1.44,.99,red,null,0,2)
  for(let j=0;j<7;j++){
   const z=-55-j*13
   b.bar([s*9,0,z],[s*9,7,z],.116,steel)
   b.box(s*8.19,7,z,1.84,.19,.35,white,null,0,2)
  }
 }
 for(let j=-6;j<=6;j++){
  b.box(j*2,60.9,-121.14,1.986,.15,.14,steel)
  b.box(j*2,59.62,-121.14,.036,3.62,.29,steel)
  b.box(j*2,61.31,-121.22,.168,.197,.24,j%3?amber:red,null,0,1.91)
 }
 b.box(0,59.61,-124.28,29,3.85,5.47,white,null,0,2)
 b.box(-8.17,5.21,-10.99,2.66,1.34,.27,dark);sign(5,-8.17,5.21,-10.81,2.54,1.23)
 b.bar([-8.6,0,-11.19],[-8.6,6.12,-11.19],.101,steel)
}
function signals(b,s,x,z){
 b.bar([x,0,z],[x,6.9,z],.122,dark,.078)
 b.bar([x,6.42,z],[x-s*3.9,6.42,z],.067,steel)
 b.box(x-s*3,6.22,z,2.42,.94,.39,dark)
 for(let j=0;j<3;j++){
  let w=x-s*3+(j-1)*.728
  b.bar([w,6.22,z+.15],[w,6.22,z+.33],.344,0x10161b)
  b.bar([w,6.22,z+.33],[w,6.22,z+.37],.245,j===2?red:0x172e33,.245,j===2?2:.3)
  b.box(w,6.57,z+.408,.62,.069,.57,dark)
 }
 b.box(x,3.4,z,.77,1.12,.66,dark)
 b.orb(x,3.772,z+.349,.067,.067,.044,red,null,2)
 b.box(x,3.582,z+.349,.159,.223,.044,red,null,0,2)
 for(const k of [-1,1]){
  b.box(x+k*.058,3.431,z+.349,.054,.171,.044,red,null,0,2)
  b.box(x+k*.123,3.585,z+.349,.038,.18,.044,red,null,0,2)
 }
 b.box(x,4,z+.24,.82,.073,.74,dark)
 for(const h of [1.16,1.83,4.51,4.72])b.bar([x,h,z],[x,h+.076,z],.136,steel)
 b.box(x,1.53,z+.12,.248,.53,.115,0x645125)
 b.orb(x,1.45,z+.181,.084,.084,.033,amber)
}
function crossing(b,sign,r,panel){
 // The glazed corner faces the camera across the long diagonal crossing.
 const glass=[.338,.008,.662,.996],silver=[.004,.009,.329,.997],shops=[.676,.009,.997,.997]
 const slate=0x243141
 panel(11,15.85,-44.6,26,31.9,-.21,.95,...glass,1.03)
 b.box(11,16,-53,24.8,32,7,slate)
 // Extruded mullions follow the same radius as the curtain wall.
 const corner=(u,y,offset=.08)=>{
  const a=-.21+u*.95,R=26/.95
  return [11+R*(Math.sin(a)+Math.sin(.21))+offset*Math.sin(a),y,-44.6+R*(Math.cos(a)-Math.cos(.21))+offset*Math.cos(a)]
 }
 for(let i=0;i<=12;i++){
  const u=i/12-.5
  b.bar(corner(u,0),corner(u,31.94),i%3===0?.103:.052,slate,undefined,.39,4)
  if(i)for(const h of [4.4,16.96,31.96]){
   const p=corner(u,h,.33),q=corner(u-1/12,h,.33)
   b.bar(p,q,h===16.96?.18:.113,slate,undefined,.4,5)
   if(h===16.96)b.bar(corner(u,h-.126,.46),corner(u-1/12,h-.126,.46),.039,0xf2d4a3,.039,1.12,4)
  }
 }
 panel(22.91,15.85,-52,12,31.9,-1.28,0,.34,.466,.55,.99,.66)
 panel(-24.3,14.3,-53,29,28.7,.36,.58,...shops,1.05)
 b.box(-24.7,14.1,-63,26,28.6,8,slate)
 panel(-43,17.6,-42,27,35.4,.95,0,...silver,.87)
 panel(35,17.7,-39,25.4,35.6,-.64,.46,...silver,.91)
 panel(-14.64,13,-63.1,19,26,1.32,0,...silver,.74)
 panel(-8.2,10,-88,14,20,1.4,0,...shops,.73)
 panel(7.6,17,-96,18,34,-1.49,0,...silver,.63)
 for(let s of [-1,1]){
  panel(s*26.4,15,-12,26,30,-s*1.5,0,...(s===1?shops:glass),.84)
  panel(s*26.4,15,14,26,30,-s*1.5,0,...silver,.8)
  for(let j=0;j<10;j++){
   const x=s*[22,23,22,20,17,14,7,27,33,38][j],z=j<6?-10-5*j:-40.9
   b.bar([x,0,z],[x,5.2,z],.187,0x1e2023,.12)
   for(const k of [-1,1])b.bar([x,2.3,z],[x+k*1.16,4.92,z],.093,dark,.023)
  }
  signals(b,s,s*14.3,-17);signals(b,s,s*19,-38)
  for(let j=0;j<9;j++){
   const x=s*(23+Math.abs(j-4)*1.1),z=-4-j*4.1
   b.box(x,.072,z,2.8,.165,4.1,0x495059)
   b.box(x-s*1.12,.17,z,.31,.08,4.09,0xbdae69)
   b.bar([x-s*1.21,.06,z],[x-s*1.21,1.08,z],.059,steel)
   b.box(x-s*1.28,.92,z,.094,.084,4.12,dark)
  }
  for(const [X,z] of [[17,-22],[11,-39],[22,-32],[9,-61]]){
   const x=s*X
   b.bar([x,.03,z],[x,8.11,z],.124,dark,.076)
   b.bar([x,7,z],[x-.89*s,7.57,z],.063,steel)
   b.box(x-s*1.29,7.57,z,1.14,.154,.51,dark)
   b.box(x-s*1.29,7.48,z,1.02,.065,.42,0xffeac6,null,0,1.21)
   b.box(x,1.06,z,.58,1.42,.65,0x384352)
   b.box(x,1.31,z+.347,.46,.112,.025,steel)
  }
  for(let i=0;i<12;i++){
   let x=s*(3.6+i*1.56),z=-40.38+Math.sin(x*.19)*.44
   b.bar([x,.04,z],[x,1.02,z],.098,slate,.082)
   b.box(x,.88,z,.179,.085,.175,white)
   if(i%3===1){
    b.box(x,.63,z-1,2.7,1.22,1.27,0x384041)
    b.orb(x,1.21,z-1,1.28,.54,.6,0x263d38)
   }
  }
  // The two avenues recede at different angles; the central lane stays clear.
  for(let j=0;j<11;j++){
   let x=s*(8.4+r()*2),z=-60-7*j
   b.bar([x,0,z],[x,5.35,z],.081,steel)
   b.box(x,5.19,z,.77,.33,.44,j%2?white:red,null,0,1.2)
  }
 }
}
function plaza(b,sign,r){
 for(const s of [-1,1]){
  const x=s>0?59.8:-60.8,z=s>0?-82.7:-79.7
  // Cornice, lantern and arcade detailing over the LOD2 domes.
  for(let j=-3;j<=3;j++){
   const X=x+j*2.88
   b.box(X,7.35,z,.51,14.7,.58,0xdcb88b)
   b.box(X,13.89,z,.93,.43,.87,white)
   b.box(X,1.07,z,.89,2.14,.77,0x96806e)
  }
  for(const y of [5,14.6,15.2])b.box(x,y,z,20.8,.39,.62,0xfad7a4)
  b.bar([x,26.1,z-18],[x,33.4,z-18],1.54,dark,.93)
  b.bar([x,33.3,z-18],[x,36,z-18],1.51,steel,.09)
  for(let j=0;j<10;j++){
   const X=s*(16+4.77*j),Z=-16-j*6.18
   b.box(X,.3,Z,3.3,.63,4.6,0x998d7b)
   b.bar([X,0,Z],[X,4.47,Z],.31,0x423128,.13)
   for(let a=0;a<4;a++)b.bar([X,2+r(),Z],[X+Math.sin(a*3.6)*1.3,4.1+r(),Z+.56*Math.cos(a*3.6)],.107,0x36211c,.04)
   const xx=X-s*3.9
   b.bar([xx,0,Z],[xx,5.72,Z],.093,dark,.068)
   b.box(xx,5.7,Z,.69,.12,.69,dark);b.box(xx,5.27,Z,.36,.76,.36,white,null,0,2)
   b.box(xx,.76,Z,.32,1.52,.32,dark)
  }
 }
 sign(4,-2.3,17.17,-88.41,3.93,3.93)
 for(const [x,z] of [[-2.3,-86.58],[-60.8,-77.51],[59.8,-80.51]]){
  b.box(x,4.1,z,22.4,.42,5.48,0x44362e)
  b.box(x,4.34,z,22.61,.15,5.57,0x312b2b)
  b.box(x,3.87,z+2.69,22.47,.128,.076,0xffd398)
  for(let i=-3;i<=3;i++){
   b.bar([x+i*3.45,0,z+1.95],[x+i*3.45,3.91,z+1.95],.14,dark,.103)
   b.box(x+i*3.45,3.81,z+1.95,1.85,.095,.168,white,null,0,1.35)
   b.box(x+i*3.45,2.3,z-1.5,3.29,4.57,1.87,0x2e2523)
   b.box(x+i*3.45,2.6,z-.53,2.48,1.81,.09,0x946038)
  }
 }
 sign(7,-2.3,5.13,-83.68,6.24,1.71)
 for(const s of [-1,1])for(let j=0;j<7;j++){
  const x=s*(12.86+j*2.41),z=-23.7-j*4.6
  b.box(x,.492,z,3.76,.107,.73,0x563f32)
  b.box(x,.862,z-.356,3.77,.651,.079,0x553629)
  for(const side of [-1,1])b.box(x+1.35*side,.28,z,.102,.58,.51,dark)
 }
 for(let j=-4;j<=4;j++){
  b.box(-2.3+j*2.46,5.62,-88.99,.47,11.25,.53,0xe8d3af)
  b.box(-2.3+j*2.46,11.18,-88.99,.86,.72,.82,white)
 }
 b.box(-2.3,11.9,-88.98,21.64,.65,.68,0xe6d3b8)
}
function ebisu(b,sign,r,panel){
 const warm=0xffbc6e,stone=0x5c5758
 const ranges=[.006,.146,.271,.39,.516,.683,.838,.997]
 // Low floating firing piers leave long slivers of open water between lanes.
 for(let lane=-1;lane<=1;lane++)for(const s of [-1,1]){
  const x=lane*4.55+s*1.863
  b.box(x,-.189,-22,.132,.48,45,0x36414a)
  for(let i=0;i<17;i++){
   b.box(x,.061,-i*2.58,.102,.038,2.47,i%4?0x737880:warm)
   b.box(x,.084,-i*2.58,.084,.037,.104,dark)
  }
 }
 // Each quay has a different series of narrow lots, stairs and outriggers.
 for(const s of [-1,1]){
  const x=s*19.7
  b.box(x,-.91,-23,5.58,2.64,196,stone)
  b.box(x,.41,-23,5.68,.14,196,0x645951)
  b.box(s*16.88,.24,-23,.084,.093,196,warm,null,0,1.2)
  for(const y of [1.04,1.5])b.box(s*17,y,-19,.085,.068,168,steel)
  for(let j=0;j<50;j++)b.box(s*17,1,27-j*2.09,.109,1.07,.118,dark)
  for(let j=0;j<17;j++){
   const z=21-j*6.8,slot=(j+(s+1)+(j>6&&s>0?1:0))%4
   const w=6.85,H=13+r()*11,X=s*(20.59+r()*1.01)
   b.box(X+s*3.45,H*.5,z,6.79,H+.79,w,dark)
   panel(X,H*.5+.45,z,w,H,-s*1.57,0,ranges[slot],.001,ranges[slot+1],.989,1.16)
   const trim=[0x583231,0x2a343e,0x6b3f34,0x222a34][slot]
   const eave=.86+r()*.77
   b.box(X-s*eave*.47,3.72,z,eave,.17,w-.23,trim,[0,0,s*.15])
   b.box(X-s*eave,3.55,z,.084,.28,w-.24,trim)
   if(j%2===0)for(let i=-2;i<=2;i++)b.box(X-s*eave,3.15,z+.77*i,.083,.71,.72,trim)
   b.box(X-s*1.24,.54,z+.71,1.41,.212,4.44,stone)
   for(const dz of [-2.83,2.83]){
    b.box(X-s*.7,2.02,z+dz,.135,3.39,.137,0x392e27)
    b.box(X-s*.86,3.51,z+dz*.72,.121,.077,1.06,white,null,0,1.16)
   }
   if(j%2===1){
    b.box(X-s*.36,7.23,z,.86,.17,w-.17,stone)
    b.box(X-s*.73,8.24,z,.069,.069,w-.21,steel)
    for(let h=-2;h<=2;h++)b.box(X-s*.73,7.81,z+h*1.5,.047,1.02,.055,steel)
   }
  }
  // Posters sit on buildings, with independent side walls and roof details.
  const X=s*15.9,yaw=-s*.83
  for(let j=0;j<3;j++){
   const k=s>0?[3,2,0][j]:[5,6,4][j],H=(s>0?[14,20,18]:[23,28,26])[j],w=7.38
   const xx=X+s*(j-1)*w*Math.cos(yaw),zz=-46+(j-1)*w*Math.sin(-yaw)*s
   panel(xx,H*.5+.53,zz,w,H,yaw,0,ranges[k],k>3?.159:.005,ranges[k+1],.991,1.04)
   const xx2=xx-2.68*Math.sin(yaw),zz2=zz-2.68*Math.cos(yaw)
   b.box(xx2,H*.5,zz2,w,H+.68,5.28,dark,[0,yaw,0])
   b.box(xx2,H+.57,zz2,w+.065,.29,5.47,steel,[0,yaw,0])
   b.box(xx2,H+1.13,zz2,3.5,1.35,2.2,stone,[0,yaw,0])
  }
  // Stone embankments and the repeated warm paper lanterns above the towpath.
  for(let j=0;j<7;j++){
   const z=8-j*8.8,x=s*16.98
   b.bar([x,.54,z],[x,4.15,z],.068,dark)
   b.bar([x,4.12,z],[x,4.12,z-8.8],.028,dark)
   for(let i=0;i<9;i++){
    const Z=z-(i+.5)*8.8/9,Y=3.58-.118*Math.sin(i*.39)
    b.orb(x,Y,Z,.222,.376,.21,i%7?0xffbb78:0xec633d,null,1.07,6)
    b.box(x,Y+.4,Z,.093,.28,.094,dark)
    b.box(x,Y-.336,Z,.232,.09,.24,dark)
    b.box(x-s*.204,Y,Z,.031,.25,.058,0x713424)
   }
  }
 }
 // Slender oval observation wheel on the eastern reach of the canal.
 const point=(i,f=1)=>[13.26+Math.sin(i*.2618)*8.3*f,22.4+Math.cos(i*.2618)*19.5*f,-70+Math.sin(i*.2618)*5.8*f]
 for(let j=0;j<24;j++){
  b.bar(point(j),point(j+1),.42,0xdd932b,.42,.4,5)
  b.bar(point(j,.9),point(j+1,.9),.19,warm,.19,1.24,4)
  b.bar(point(j),point(j+1,.9),.135,0xd17b24,.135,.4,4)
  const [x,y,z]=point(j)
  b.box(x,y-.6,z+.5,1.48,1.76,1.49,0x94372b)
  b.box(x,y-.4,z+.52,1.51,.74,1.51,0xd6b77e)
 }
 b.box(14,11.84,-77,16.92,23.71,7.34,0x232735)
 panel(14,11.87,-72.88,16.85,23.8,-.024,0,.004,0,.428,.99,.94)
 // The central, rounded span remains open beneath the deck.
 // The moored launch sits well outside all three lanes.
 const px=-12.59,pz=-20.55
 b.box(px,.071,pz,2.62,.68,8.7,0x23445a)
 b.box(px,.472,pz,2.73,.22,8.78,0xb8b8aa)
 b.box(px,1.41,pz-1,2.24,1.77,5.38,0x454449)
 panel(px+1.121,1.438,pz-1,5.29,1.68,1.569,0,.526,.789,.83,.992,.89)
 b.box(px,2.36,pz-1,2.61,.21,6.91,0x828681)
 for(let s of [-1,1]){
  for(let j=0;j<4;j++){
   b.box(px+1.14*s,1.67,pz-3.13+j*1.34,.052,.84,.054,0x385056)
   b.box(px+1.31*s,2.24,pz-3.13+j*1.34,.064,.077,1.21,white,null,0,1.26)
  }
  for(let j=0;j<4;j++){
   const z=pz+j*2.09-2.91
   b.bar([px+s*1.327,.074,z],[px+s*1.39,.074,z],.328,0x151e29,.326,.17,9)
   b.bar([px+s*1.383,.074,z],[px+s*1.406,.074,z],.171,steel,.171,.43,9)
   b.bar([px+s*1.2,.559,z],[px+s*1.2,1.11,z],.028,steel)
   b.box(px+s*1.161,1.951,z-.36,.077,.058,.69,warm,null,0,1.18)
  }
  b.box(px+s*1.344,1.11,pz,.049,.056,8.57,steel)
  b.box(px+s*1.332,.269,pz,.065,.099,8.61,0xe69432)
  b.box(px+s*.53,1.248,pz+1.73,.83,.088,.132,dark)
  b.box(px+s*.892,.17,pz+4.38,.57,.126,.084,white,null,0,1.3)
  b.box(px+.493*s,1.71,pz+1.71,.887,.716,.1,0x1f3246)
  b.bar([px+s*1.19,.564,pz+4.26],[px+s*1.19,1.17,pz+4.26],.032,steel)
  b.box(px+s*1.19,1.18,pz+3.02,.061,.06,2.5,steel)
 }
 b.box(px,1.184,pz+4.26,2.4,.068,.059,steel)
 b.box(px,2.56,pz-1,.953,.31,.644,0x293b41)
 b.bar([px,2.43,pz-2],[px,3.14,pz-2],.045,steel)
 b.box(px,3.1,pz-2,.57,.068,.084,white,null,0,1.12)
 b.bar([px-.22,2.43,pz-1],[px-.22,3.38,pz-1],.018,dark)
 b.box(px,1.39,pz+1.714,.126,1.39,.098,steel)
 for(let j=0;j<5;j++){
  const z=-66-j*10
  for(let s of [-1,1]){
   b.box(s*9.46,6,z,6.9,15+j*3,9.8,0x202936)
   panel(s*5.87,8+j*1.42,z,9.8,16+j*2.91,-s*1.55,0,.003,.012,.495,.99,.87)
   b.box(s*5.79,.11,z,.23,.13,9.86,warm,null,0,1.33)
  }
 }
 b.box(0,3.94,-56,34.36,1.04,8.37,stone)
 for(let j=-18;j<=18;j++){
  const a=j*.05,x=21*Math.sin(a),z=-71+21*Math.cos(a)
  b.box(x,4.69,z,.083,1.48,.104,steel)
  b.box(x,5.46,z,1.11,.129,.13,steel,[0,a,0])
  b.box(x,3.93,z-1.07,1.21,.99,2.73,stone,[0,a,0])
  b.box(x,3.69,z+.39,1.18,.096,.14,warm,[0,a,0],0,1.15)
 }
}
const propVS=`attribute vec4 paint;varying vec4 C;varying vec3 P;
 void main(){P=position;C=paint;C.rgb*=paint.a>1.?1.28:.73+.42*dot(normal,vec3(.48,.81,.33));
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const propFS=`varying vec4 C;varying vec3 P;uniform vec3 fogCol;
 void main(){gl_FragColor=vec4(mix(C.rgb,fogCol,min(.56,length(P)*.0024)),1.);}`
export function district(root,tex,U){
 const data=tex.cities
 const buildings=new T.ShaderMaterial({uniforms:U,vertexShader:blocksVS,fragmentShader:blocksFS,side:T.DoubleSide})
 const props=new T.ShaderMaterial({uniforms:U,vertexShader:propVS,fragmentShader:propFS})
 const water=new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 P;
 void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`varying vec3 P;uniform sampler2D norm,canal;uniform float city,time;
 void main(){
  vec2 r=texture2D(norm,P.xz*vec2(.062,.31)+vec2(.0,.023*time)).xy-.5;
  vec3 v=normalize(P-cameraPosition);
  float a=v.x+(.28*r.x+.05*r.y);
  vec3 c=vec3(.023,.056,.102);
  if(city==3.){
   // Reflect the facade ray analytically. No second scene render per eye.
   float t=(21.-abs(P.x))/max(.062,abs(v.x)+r.x*.11);
   float u=fract((P.z+t*(v.z+r.x*.09))*.034+.44);
   float wave=sin(P.z*8.+time*1.13+8.*r.y)+sin(P.z*15.-time*.76+P.x*3.12);
   u+=wave*.024;
   float h=clamp((-v.y*t+r.y*3.)/19.,.04,.98);
   c+=texture2D(canal,vec2(u,h)).rgb*vec3(.43,.55,.62);
   float shine=smoothstep(.43,.96,cos((u+wave*.013)*48.));
   c+=vec3(.61,.312,.125)*shine*max(0.,.36+.27*wave);
   c+=vec3(.04,.105,.14)*(.5+.24*wave);
   c+=vec3(.43,.215,.069)*smoothstep(.24,.94,cos(u*61.+r.x*.96))*exp(-h*3.);
   vec2 virtualLight=vec2(17.,3.89);
   float footprint=1.-smoothstep(.09,.46,abs(abs(v.x)/max(.014,-v.y)-virtualLight.x/(virtualLight.y+cameraPosition.y)+wave*.17));
   c+=vec3(.51,.24,.106)*footprint*(.47+.21*wave);
   c*=vec3(.78,.83,.94);
  }
  else c+=vec3(1.,.59,.27)*(.14+exp(-abs(a-.3)*8.));
  gl_FragColor=vec4(c*(.76+r.x),1.);
 }`})
 const map=fixtures(),plates=shopAtlas(),group=new T.Group()
 // Bake the two canopy cutouts once, before entering XR.
 const leaves=[trees(true),trees(false)]
 root.add(group)
 let townGeometry
 function build(place){
  for(const m of group.children){
   if(leaves.includes(m))continue
   m.geometry.dispose()
   if(m.material.uniforms.atlas)m.material.dispose()
  }
  group.clear();townGeometry=null
  if(place>=4)return
  const b=new Builder(true),panels=frontage(place===1?tex.crossing:place===3?tex.canal:map)
  ;[span,crossing,plaza,ebisu][place](b,panels.sign,random(191),panels.panel)
  townGeometry=cityBlocks(data[place],place)
  const town=new T.Mesh(townGeometry,buildings)
  if(place===1||place===3)group.add(shopDetails(place,b,plates))
  group.add(town,new T.Mesh(b.build(),props),panels.build())
  if(place===2||place===1)group.add(leaves[place-1])
  if(place===0||place===3){
   const sea=new T.Mesh(new T.PlaneGeometry(628,610),water)
   sea.rotation.x=-Math.PI/2;sea.position.y=place?-.31:-11;group.add(sea)
  }
 }
 function detail(low){
  const geo=townGeometry
  if(geo)geo.setDrawRange(0,low?geo.userData.low:Infinity)
 }
 return {build,detail}
}

// A small cutout canopy is baked only when entering the plaza. Fixed in the
// scene, two angled layers for stereo parallax, no camera-facing rotation.
function trees(green){
 const c=document.createElement('canvas');c.width=c.height=512
 const t=c.getContext('2d'),r=random(928)
 const spots=[]
 for(let j=0;j<99;j++){
  let a=r()*6.283,k=Math.sqrt(r())
  spots.push([262+186*k*Math.cos(a),250+177*k*Math.sin(a)])
 }
 for(const [x,y] of spots){
  t.beginPath();t.moveTo(256,452);t.quadraticCurveTo(256,390,x,y);t.strokeStyle='#2b2017';t.lineWidth=3+r()*4;t.stroke()
 }
 for(const [x,y] of spots)for(let j=0;j<154;j++){
  const a=r()*6.28,h=Math.sqrt(r()),u=x+57*h*Math.sin(a),v=y+52*h*Math.cos(a)
  t.fillStyle=green?'hsl('+(105+r()*48)+' 29% '+(6+12*r()+.09*(y-v))+'%)':'hsl('+(29+r()*24)+' 69% '+(13+24*r()+11*(x/512)-.22*(v-y))+'%)'
  t.beginPath();t.ellipse(u,v,3+r()*7,1+r()*5,a,0,6.29);t.fill()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const m=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,alphaTest:.43,side:T.DoubleSide}),40),o=new T.Object3D()
 m.count=0
 for(const s of [-1,1])for(let j=0;j<10;j++)for(const a of [-1,1]){
  o.position.set(s*(16+4.77*j),5.87,-16-j*6.18);o.scale.set(6+r(),6+r(),1)
  if(green){
   const X=[22,23,22,20,17,14,7,27,33,38][j]
   o.position.set(s*X,5.57,j<6?-10-5*j:-40.9);o.scale.set(2.95+2*r(),3.44+2.26*r(),1);o.position.y+=.57*Math.cos(14.61*j+s)
  }
  o.rotation.y=-s*.79+a*.49;o.updateMatrix();m.setMatrixAt(m.count++,o.matrix)
 }
 return m
}
function shopDetails(place,b,map){
 const lit=frontage(map)
 function box(i,x,y,z,w,h,a){
  const u=(i%8)/8,v=Math.floor(i/8)/2
  b.box(x-.191*Math.sin(a),y,z-.191*Math.cos(a),w+.115,h+.13,.2,0x252737,[0,a,0])
  lit.panel(x,y,z,w,h,a,0,u+.003,v+.006,u+.122,v+.494,1.06)
 }
 if(place===1){
  box(10,-17.39,12.3,-49.54,1.57,9.6,.31)
  box(11,22.38,14,-42.51,1.76,12,-.62)
  box(8,-33.3,20,-44.52,2.12,11.41,.74)
  box(12,30.2,18,-33.34,1.86,10.3,-.67)
  box(14,16.6,3.41,-41.27,.79,3.55,-.27)
  box(9,-11.46,7.3,-49.91,1.07,6.56,.24)
  for(let j=0;j<8;j++)box(8+j%6,(j%2?1:-1)*(5.97+j*.21)-1.3,8+(j%3)*3,-60-j*5,1.87,7.53,j%2?-.62:.62)
 }else{
  for(const s of [-1,1])for(let j=0;j<4;j++){
   const z=-7.6-j*7.41+(s>0?2.38:0)
   const x=s*19.48
   box((s+1+j*3)%6,x,6+2.82*(j%3),z,1.08+(j%2)*.38,5.73+1.44*(j%3),-s*.52)
   for(const y of [5.62,7.22])b.bar([x,y+2.82*(j%3),z-.09],[s*22,y+2.82*(j%3),z-.09],.083,dark)
  }
  box(3,12.17,13.1,-48,1.62,9.7,-.63)
  box(1,-10.36,10.8,-50,1.37,9.1,.73)
  box(2,19.21,12.74,-37.1,1.48,8.46,-.87)
  box(5,-19.18,13.35,-37.2,1.66,6.75,.71)
  for(let j=0;j<12;j++)box(j%6,(j%2?1:-1)*5.11,8+j%4*1.53,-67-j*3.64,1.27,5.91,j%2?-.61:.63)
 }
 return lit.build()
}

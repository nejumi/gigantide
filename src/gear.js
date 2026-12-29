import * as T from 'three'
import {Builder,vec,surface} from './mesh.js'
import {W,cap} from './game.js'
import {cargo} from './cargo.js'
const black=0x161b21,carbon=0x232d36,gun=0x404e58,alloy=0x687982,brass=0xcca358,white=0xa9b7ba,cyan=0x32e4ff,orange=0xed6522,blue=0x205974
const pi=Math.PI
function weapon(type,fast=false){
 const b=new Builder(fast),c=[cyan,orange,0x8bf7ff,0xb964ff,0xff8744,0xff4523,0x49ffc4][type]
 const bar=(z,l,r,m,t=.7,x=0,y=0,k=18)=>b.bar([x,y,z],[x,y,z-l],r,m,r,t,k)
 b.box(0,-.05,.07,.163,.206,.513,carbon,null,.035)
 b.box(0,.024,.04,.156,.098,.377,gun,null,.018)
 b.box(0,.078,.101,.094,.036,.262,black,null,.006)
 b.box(0,-.174,.007,.095,.196,.136,black,[-.18,0,0],.016)
 b.box(0,-.116,.322,.151,.16,.22,black,null,.025)
 for(let s of [-1,1]){
  b.box(s*.072,.051,.11,.024,.019,.182,black,null,.005)
  for(let i=0;i<4;i++){
   const z=i*.043+.04
   b.bar([s*.073,.058,z],[s*.073,.063,z],.006,alloy,.006,.52,6)
   b.bar([s*.073,.063,z],[s*.073,.064,z],.003,carbon,.003,.42,6)
  }
 }
 for(let i=0;i<14;i++)b.box(0,.098,.217-.019*i,.102,.014,.01,alloy,null,.002)
 for(const s of [-1,1]){
  b.box(.08*s,-.018,.045,.024,.091,.292,gun,null,.009)
  b.box(s*.084,.034,.045,.014,.015,.28,black)
  b.box(s*.086,.036,.083,.014,.008,.183,c,null,0,2)
  b.box(s*.089,-.07,.015,.036,.037,.361,carbon,null,.005)
  for(let j=0;j<5;j++){
   const z=-.067+j*.057
   b.bar([s*.088,-.023,z],[s*.097,-.023,z],.009,alloy,.009,.8,6)
   b.bar([s*.097,-.023,z],[s*.098,-.023,z],.005,black,.005,.8,6)
  }
  b.box(.058*s,.125,-.077,.023,.075,.042,alloy,[0,0,s*.26],.004)
  b.box(.048*s,.161,-.077,.015,.015,.022,c,null,0,2)
 }
 b.box(0,.06,.251,.128,.08,.048,black,null,.012)
 for(let i=0;i<5;i++)b.box(-.04+.02*i,.065,.277,.014,.027,.003,c,null,0,2)
 b.box(0,.082,.229,.067,.013,.036,c,null,0,2)
 if(type===1){
  for(let j=0;j<9;j++){
   const x=-.081-j*.024,y=-.087-.004*j*j
   bar(.191,.12,.013,brass,.7,x,y,10);bar(.196,.01,.014,0x8c5e37,.63,x,y,10)
   bar(.07,.03,.009,0xb76c46,.6,x,y,9)
  }
  bar(-.094,.195,.143,carbon);bar(-.118,.082,.153,alloy);bar(-.152,.035,.154,0xaf5426)
  for(let i=0;i<20;i++){
   let a=i*pi*.1
   b.box(Math.cos(a)*.144,Math.sin(a)*.144,-.231,.026,.024,.081,gun,[0,0,a])
  }
  b.bar([-.203,-.051,-.048],[-.135,-.051,-.048],.121,gun,.121,.62,24)
  b.bar([-.193,-.051,-.048],[-.165,-.051,-.048],.126,orange,.126,.55,24)
 }else if(type===0){
  bar(-.153,.37,.034,black)
  for(let i=0;i<3;i++)bar(-.467-i*.03,.024,.038,i===1?alloy:carbon)
  b.box(0,.001,-.276,.124,.127,.262,gun,null,.019)
  for(let i=0;i<8;i++){
   b.box(0,.069,-.175-i*.029,.109,.021,.016,black)
   b.box(-.059,0,-.185-i*.029,.014,.039,.02,black,[-.3,0,0])
  }
  b.box(0,.105,-.382,.015,.108,.022,carbon)
  b.box(0,.154,-.382,.009,.012,.023,c,null,0,2)
 }else if(type===4){
  for(let i of [-1,1]){
   bar(-.138,.592,.055,gun,.79,i*.057);bar(-.61,.132,.063,black,.8,i*.057)
   bar(-.663,.016,.064,orange,.7,i*.057);bar(-.74,.004,.039,0x060708,.1,i*.057)
   for(let j=0;j<4;j++){
    const x=i*.118,z=.069-j*.056
    b.bar([x,-.139,z],[x,.008,z],.026,0xa72917)
    b.bar([x,.007,z],[x,.031,z],.027,brass)
   }
  }
  b.box(0,-.065,-.334,.248,.118,.286,gun,null,.024)
  for(let j=0;j<7;j++)b.box(0,-.097,-.23-j*.034,.254,.071,.019,black)
  b.box(0,.06,-.67,.042,.06,.036,c,null,0,2)
 }else if(type===5){
  bar(.218,.929,.149,gun);bar(-.619,.164,.167,carbon);bar(-.691,.033,.171,c,2)
  bar(-.78,.008,.12,black)
  for(let j=0;j<9;j++)bar(-.14-.05*j,.012,.155,black)
  for(let i of [-1,1]){
   bar(.06,.5,.082,0x4e624d,.6,i*.158,-.028)
   bar(-.39,.048,.085,orange,.66,i*.158,-.028)
   b.box(.158*i,.049,-.235,.045,.02,.228,c,null,0,2)
  }
  b.box(0,.188,.04,.244,.11,.22,black,null,.025)
  b.box(0,.188,.154,.18,.056,.006,c,null,0,2)
 }else if(type===6){
  bar(.1,.85,.044,c,2)
  for(let j=0;j<6;j++){
   let x=.11*Math.sin(j*pi/3),y=.11*Math.cos(j*pi/3)
   b.bar([x,y,-.18],[x*1.36,y*1.36,-.54],.038,gun,.026)
   b.bar([x*1.36,y*1.36,-.54],[x*.83,y*.83,-.715],.026,alloy,.02)
   b.bar([x*.83,y*.83,-.715],[x*.76,y*.76,-.75],.023,c,.016,2)
  }
  for(let j=0;j<4;j++)bar(-.28-j*.068,.032,.083,carbon)
  for(let i of [-1,1])b.box(.115*i,.008,.063,.044,.154,.309,alloy,null,.017)
 }else{
  bar(-.14,.46,.044,black)
  for(let i=0;i<9;i++)bar(-.15-i*.052,.019,.061,c,2)
  for(let i=0;i<(type===2?2:3);i++){
   let a=i*2*pi/(type===2?2:3)
   const x=.084*Math.cos(a),y=.084*Math.sin(a)
   b.box(x,y,-.402,.052,.083,.519,alloy,[0,0,a],.011)
   for(let j=0;j<7;j++)b.box(x,y,-.22-j*.056,.06,.092,.03,carbon,[0,0,a],.004)
   b.box(x,y,-.631,.058,.086,.02,c,[0,0,a],0,2)
  }
 }
 return b.build()
}
function rotor(fast=false){
 const b=new Builder(fast)
 for(let j=0;j<6;j++){
  let a=j*pi/3,x=.081*Math.cos(a),y=.081*Math.sin(a)
  b.bar([x,y,-.234],[x,y,-.795],.026,alloy,.026,.81,12)
  b.bar([x,y,-.711],[x,y,-.813],.032,carbon,.032,.86,12)
  b.bar([x,y,-.809],[x,y,-.819],.025,black)
 }
 for(let z of [-.32,-.596,-.711]){
  b.bar([0,0,z],[0,0,z-.041],.124,gun,.124,.65,20)
  b.bar([0,0,z-.014],[0,0,z-.025],.126,z===-.596?orange:black,.126,.6,20)
  for(let i=0;i<12;i++)b.box(.123*Math.cos(i*pi/6),.123*Math.sin(i*pi/6),z-.02,.009,.017,.031,alloy,[0,0,i*pi/6])
 }
 return b.build()
}
function soldier(fast=false){
 const b=new Builder(fast)
 b.box(0,1.107,.068,.389,.369,.257,black,[.13,0,0],.064)
 b.box(0,1.361,0,.455,.43,.295,carbon,[.18,0,0],.086)
 b.box(0,1.37,.173,.332,.417,.166,gun,[.2,0,0],.054)
 b.box(0,1.349,.249,.263,.311,.051,black,[.2,0,0],.017)
 for(let i=0;i<3;i++)b.box(0,1.259+i*.049,.259+i*.009,.18,.017,.02,cyan,[.2,0,0],0,2)
 b.bar([0,1.415,-.047],[0,1.658,-.085],.129,black,.103)
 b.bar([0,1.528,-.05],[0,1.59,-.061],.155,gun,.137)
 b.orb(0,1.657,-.106,.128,.151,.148,black)
 b.orb(0,1.723,-.109,.154,.141,.169,blue,[.21,0,0],.72,12)
 b.box(0,1.691,-.185,.288,.096,.173,black,null,.04)
 b.box(0,1.701,-.257,.256,.056,.037,cyan,null,.01,1.2)
 b.box(0,1.718,.05,.122,.023,.015,cyan,[.16,0,0],0,2)
 for(let s of [-1,1]){
  b.box(s*.102,1.752,-.09,.045,.049,.287,carbon,[-.08,0,0])
  for(let j=0;j<3;j++){
   b.box(.131*s,1.737,-.156+j*.04,.016,.063,.021,gun,[.05,0,-.24*s])
   b.box(.242*s,1.393-j*.028,.044,.137,.018,.164,black,[.1,0,0])
   b.box(.057*s,1.112,.198+j*.006,.07,.078,.014,carbon)
  }
  b.box(.142*s,1.686,-.09,.051,.116,.083,gun,null,.02)
  b.box(.147*s,1.692,-.09,.056,.018,.058,cyan,null,0,2)
  b.box(s*.094,1.521,.281,.114,.065,.016,gun)
  for(let j=0;j<4;j++){
   b.box(.135*s,1.26+j*.066,.261+j*.013,.041,.05,.027,gun)
   b.box(.08*s,1.018+j*.028,.18,.13,.011,.016,alloy)
  }
  b.box(.17*s,1.44,.154,.058,.31,.088,black,[.28,0,.11*s])
  b.box(.17*s,1.43,.203,.039,.091,.011,0xa3794d,[.28,0,.11*s])
  b.box(.194*s,1.37,.07,.063,.34,.23,blue,[.18,0,0],.018)
  b.box(.196*s,1.155,.011,.068,.171,.172,gun,null,.018)
  const elbow=[.293*s,1.247,-.123],hand=[.13,1.444,s===1?-.3:-.49]
  let knee=[.188*s,.568,-.14+.17*s],foot=[.239*s,.121,.18+.22*s]
  b.bar([.111*s,1.031,.056],knee,.12,carbon,.087,.02,8)
  b.bar(knee,foot,.083,gun,.069,.24,8)
  b.box(foot[0],.089,foot[2]-.047,.173,.164,.309,black,null,.03)
  b.bar([s*.242,1.491,-.027],elbow,.101,carbon,.079,.24,9)
  b.bar([s*.29,1.276,-.124],hand,.083,gun,.052,.46,8)
  b.orb(...elbow,.082,.078,.084,black,null,.3,7)
  b.box(.206*s,.79,.072+.095*s,.111,.19,.195,carbon,[s*-.21,0,s*.12],.018)
  b.box(.21*s,.834,.157+.095*s,.113,.06,.068,gun,[s*-.21,0,s*.12])
  b.bar([s*.218,.286,.11+.206*s],foot,.095,black,.092,.1,8)
  b.orb(...knee,.102,.117,.113,blue,null,.6,7)
  b.box(.17*s,.811,.02,.127,.06,.196,black)
  b.bar([s*.227,1.46,-.003],elbow,.093,carbon,.067,.1,8)
  b.orb(.233*s,1.467,-.013,.105,.121,.138,blue,null,.56,8)
  b.box(.307*s,1.46,-.014,.045,.044,.165,orange,[0,0,s*.21])
  b.bar(elbow,hand,.072,gun,.049,.4,8);b.orb(...hand,.06,.068,.067,black,null,.1,7)
 }
 b.box(.144,1.496,-.329,.103,.126,.564,carbon)
 b.bar([.144,1.505,-.5],[.144,1.505,-.792],.033,black)
 b.box(.144,1.589,-.323,.079,.089,.206,black)
 b.box(-.142,1.66,.16,.014,.51,.014,black)
 return b.build()
}
function tank(fast=false){
 const b=new Builder(fast),olive=0x4c605f
 b.box(0,.743,0,2.58,.727,4.58,carbon,null,.17)
 b.box(0,1.117,0,3.035,.396,4.77,olive,null,.128)
 b.box(0,1.126,-2.28,2.67,.3,.72,gun,[.41,0,0],.056)
 b.bar([0,1.27,0],[0,1.583,0],1.24,carbon,1.12,.46,16)
 b.box(0,1.637,.136,2.37,.557,2.807,olive,null,.234)
 b.box(0,1.823,.214,2.12,.383,2.17,gun,null,.126)
 b.bar([-.47,1.948,.11],[-.47,2.185,.11],.382,carbon,.352,.4,12)
 b.box(-.48,2.172,.11,.756,.1,.15,alloy)
 b.box(.513,2.038,-.283,.53,.24,.36,black,null,.053)
 b.box(.513,2.05,-.455,.386,.088,.043,cyan,null,0,2)
 b.bar([0,1.655,-.947],[0,1.876,-4.832],.14,gun,.108,.8,14)
 for(let j=0;j<7;j++){
  const z=-1.059-j*.587,y=1.66+j*.033
  b.bar([0,y,z],[0,y+.016,z-.26],j<2?.264:.15,j===4?orange:carbon,j<2?.251:.15,.7,14)
 }
 for(let s of [-1,1]){
  let x=s*1.19
  b.box(x,.519,0,.726,.976,4.74,black,null,.233)
  for(let j=0;j<6;j++){
   b.box(s*1.14,1.535,-.85+.4*j,.35,.175,.33,gun,[.12,0,s*.23],.02)
   b.bar([s*1.25,1.823,-.76+j*.084],[s*1.37,1.987,-.934+j*.084],.036,carbon)
  }
  for(let i=0;i<8;i++){
   let z=-1.94+.559*i
   b.bar([x,.506,z],[s*1.571,.506,z],.28,gun,.28,.14,12)
   b.bar([s*1.56,.506,z],[s*1.599,.506,z],.208,carbon,.17,.51,10)
   b.bar([s*1.554,.506,z],[s*1.613,.506,z],.097,olive)
   b.box(s*1.535,1.009,z,.218,.505,.508,i===1?0xa54e27:olive,[.08,0,-.17*s],.048)
  }
  for(let j=0;j<20;j++)b.box(x,.06,-2.14+j*.224,.827,.111,.16,carbon)
  for(let j=0;j<4;j++)b.box(s*1.085,1.647,-.89+j*.665,.366,.528,.609,carbon,[.04,.14,-s*.25],.049)
  b.box(x,.917,2.306,.56,.132,.125,0xff3619,null,0,2)
  b.box(x,1.159,2.358,.614,.054,.067,cyan,null,0,2)
  for(let j=0;j<11;j++)b.box(s*.565,1.337,1.57+j*.065,.892,.058,.038,black)
  b.bar([s*.761,1.95,1.06],[s*.78,3.54,1.24],.023,black,.008)
  b.box(s*.54,1.68,1.49,.917,.26,.213,black,null,.045)
  b.box(s*.54,1.686,1.611,.632,.049,.054,cyan,null,0,2)
 }
 return b.build()
}
function supply(){
 let b=new Builder()
 b.box(0,.739,0,2.49,1.412,1.55,carbon,null,.145)
 b.box(0,.891,.035,2.598,.773,1.499,gun,null,.056)
 for(let s of [-1,1]){
  b.box(s*1.12,.785,0,.266,1.411,1.651,alloy,null,.043)
  b.box(s*1.12,.799,.811,.176,1.157,.052,black)
  for(let j=0;j<6;j++)b.box(s*1.12,.348+j*.17,.841,.164,.085,.034,orange,[0,0,s*.26])
  for(let z of [-.52,.48])b.bar([s*1.06,.233,z],[s*1.374,.233,z],.229,black,.229,.27,10)
  b.box(s*.803,1.448,.05,.248,.126,1.522,black,null,.02)
 }
 return b.build()
}
export function gear(root,env){
 const mesh=g=>{const o=new T.Mesh(g,env.mat);root.add(o);return o}
 const guns=[0,1,2,3,4,5,6].map(i=>weapon(i)),main=mesh(guns[0]),spin=mesh(rotor()),man=soldier(),armor=tank(),tmp=new T.Object3D()
 main.add(spin)
 // A travelling edge light on the new loadout, entirely in object space.
 const charged=surface({...env.U,boostLight:{value:0},chargeTint:{value:new T.Color()}})
 charged.fragmentShader='uniform float boostLight; uniform vec3 chargeTint;\n'+charged.fragmentShader.replace('gl_FragColor=vec4(mist(c,length(v)),1.);',`
  float edge=pow(1.-abs(dot(n,normalize(v))),2.);
  float band=exp(-16.*abs(local.z+.87-1.31*boostLight));
  c+=chargeTint*(band*(.45+1.5*edge)+.55*edge+.116)*min(boostLight*4.,1.);
  gl_FragColor=vec4(mist(c,length(v)),1.);`)
 main.material=spin.material=charged
 function charge(t,color){
  charged.uniforms.boostLight.value=cap(t,0,1)
  if(color)charged.uniforms.chargeTint.value.set(color).convertLinearToSRGB()
 }
 const allies=new T.InstancedMesh(man,env.mat,11),support=mesh(armor)
 allies.frustumCulled=false;root.add(allies)
 const supplies=cargo(root,env,{man:soldier(true),tank:tank(true),box:supply(true),guns:guns.map((_,i)=>weapon(i,true)),spin:rotor(true)})
 const origins=[],muzzle=vec(),target=vec(),base=vec(),turret=vec()
 const gunVec=vec(),end=vec(),up=vec(0,0,-1)
 function update(g,pos,dt,flash){
  let aim=g.nearest(g.lane)||g.crates.find(c=>c.hp&&c.lane===g.lane)
  target.set(aim?.x??g.lane*W,aim?.y??1.4,aim?.z??-19)
  main.visible=g.state!=='ready'
  main.geometry=guns[g.gun]
  base.set(pos.x+.302,pos.y-(g.gun===1?.405:.343),pos.z-.523+flash*.034)
  main.position.copy(base)
  gunVec.copy(target).sub(base).normalize()
  main.quaternion.slerp(tmp.quaternion.setFromUnitVectors(up,gunVec),1-Math.exp(-dt*24))
  spin.visible=g.gun===1;spin.rotation.z+=dt*(flash?14:1)
  muzzle.set(0,0,-[.56,.82,.67,.67,.76,.8,.76][g.gun]).applyQuaternion(main.quaternion).add(base)
  allies.count=g.team-1
  for(let i=0;i<allies.count;i++){
   const s=i%2===0?-1:1,k=i>>1
   const x=s*(1.84+k*.71),z=-2.18+k*.31
   tmp.position.set(x,Math.sin(g.time*3+i)*.008+.015,z);tmp.scale.setScalar(.972)
   tmp.rotation.set(.06+flash*.018,-Math.atan2(target.x-x,z-target.z),0,'YXZ');tmp.updateMatrix();allies.setMatrixAt(i,tmp.matrix)
   if(!origins[i])origins[i]=vec()
   origins[i].set(.144,1.505,-.792).applyMatrix4(tmp.matrix);env.shadow(x,z,1.52,1.31)
  }
  allies.instanceMatrix.needsUpdate=true
  support.visible=g.tank>0
  if(support.visible||!turret.z){
   support.position.set(-6.17,0,-3.52)
   const a=g.nearest(null)
   support.rotation.y=-Math.min(.31,Math.atan2((a?.x||0)+6.17,-(a?.z||-21)-3.52)*.5)
   support.updateMatrix();turret.set(0,1.88,-4.86).applyMatrix4(support.matrix);if(support.visible)env.shadow(-6.17,-3.52,5.34,6.82)
  }
  supplies(g,pos)
 }
 return {update,charge,muzzle,turret,origins,target,main,allies,support}
}

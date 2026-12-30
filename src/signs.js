import * as T from 'three'

// Small fixtures on the bridge and station, with a shared opaque atlas.
export function fixtures(){
 const c=document.createElement('canvas'),g=c.getContext('2d');c.width=1024;c.height=512
 g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<2;i++){
  g.fillStyle=i?'#25262b':'#0b3c3b';g.fillRect(0,256*i,512,256)
  g.fillStyle='#fff5d9';g.font='800 94px sans-serif';g.fillText(i?'東京駅':'←   11   ↑',256,256*i+84)
  g.font='58px Anton';g.fillText(i?'TOKYO STATION':'BAY ROUTE',256,256*i+187)
 }
 g.translate(768,256);g.fillStyle='#252528';g.fillRect(-256,-256,512,512)
 g.fillStyle='#fff2c9';g.beginPath();g.arc(0,0,240,0,Math.PI*2);g.fill()
 g.fillStyle='#1a1f28'
 for(let j=0;j<60;j++){g.rotate(Math.PI/30);g.fillRect(-5,-224,10,j%5?8:32)}
 for(const a of [-1.12,1.03]){g.save();g.rotate(a);g.fillRect(-10,-161,20,182);g.restore()}
 return new T.CanvasTexture(c)
}

// UV ranges select parts of a rectified streetscape. The same projection
// wraps curved corners, soffits and the windows of separate shops.
export function frontage(map){
 const p=[],uv=[],idx=[],light=[]
 function panel(x,y,z,w,h,yaw,bend,u0,v0,u1,v1,exposure=1){
  const n=bend?18:1
  for(let i=0;i<=n;i++){
   const u=i/n-.5,a=yaw+u*bend,r=bend?w/bend:0
   const X=x+(r?r*(Math.sin(a)-Math.sin(yaw)):w*u*Math.cos(a))
   const Z=z+(r?r*(Math.cos(a)-Math.cos(yaw)):-w*u*Math.sin(a))
   const k=p.length/3
   for(let j=0;j<2;j++){
    p.push(X,y+h*(j-.5),Z);light.push(exposure*(.84+.16*Math.cos(a)))
    uv.push(u0+(u1-u0)*(u+.5),1-(j?v0:v1))
   }
   if(i)idx.push(k-2,k,k+1,k-2,k+1,k-1)
  }
 }
 function sign(id,x,y,z,w,h){
  const rect=id===4?[.504,.004,.996,.996]:id===5?[.004,.004,.496,.496]:[.004,.504,.496,.996]
  panel(x,y,z,w,h,0,0,...rect)
 }
 function build(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('brightness',new T.Float32BufferAttribute(light,1))
  geo.setIndex(idx)
  return new T.Mesh(geo,new T.ShaderMaterial({uniforms:{atlas:{value:map}},vertexShader:`
  attribute float brightness;varying vec2 st;varying float lux;varying vec3 P;
  void main(){st=uv;lux=brightness;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:`
  varying vec2 st;varying float lux;varying vec3 P;uniform sampler2D atlas;
  void main(){
   vec3 c=texture2D(atlas,st).rgb;
   vec3 n=normalize(cross(dFdx(P),dFdy(P)));
   float rim=1.-abs(dot(n,normalize(P-cameraPosition)));
   c=c*lux*(.64+.36*smoothstep(0.,1.8,P.y));
   c+=vec3(.06,.09,.13)*rim*rim;
   gl_FragColor=vec4(mix(c,vec3(.164,.209,.264),min(.54,length(P)*.00162)),1.);
  }`}))
 }
 return {sign,panel,build}
}

// Small, fictional light boxes and shop curtains. Never put the district
// name on the architecture. The display name lives in the gameplay HUD.
export function shopAtlas(){
 const c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=1024
 const words=['大衆酒場','割烹','串かつ','お好み焼','炭火焼','寿し','商店街','古書','映画館','珈琲','レコード','書店','カラオケ','写真館','喫茶','質']
 g.textAlign='center';g.textBaseline='middle'
 words.forEach((w,i)=>{
  g.save();g.translate((i%8)*128,Math.floor(i/8)*512)
  const [a,b]=[['#a03a2c','#ffdcac'],['#dbc493','#292a36'],['#222e3d','#efcc8f'],['#e4d9bc','#7b1c16'],['#803324','#ffe4b9'],['#243d51','#e5e5d6'],['#312e30','#e1a66e'],['#33515a','#f2cf81']][i%8]
  g.fillStyle=a;g.fillRect(0,0,128,512);g.strokeStyle=b;g.lineWidth=3;g.strokeRect(7,9,114,494)
  g.fillStyle=b;g.font='bold 90px serif'
  ;[...w].forEach((s,j)=>g.fillText(s,63,64+384*(j+.5)/w.length,100))
  g.fillRect(34,44,60,3);g.fillRect(34,465,60,3)
  g.restore()
 })
 const map=new T.CanvasTexture(c);map.anisotropy=2
 return map
}

// Use the same samples, filters and event envelopes for the game and local preview.
export function makeAudio(files,seconds=0){
 let ac,master,noise,level=.48,tracks={},lastBlast=-5,seq=0,clock=null,quietUntil=-1,tail,mix,musicLevel=.56
 async function init(){
  if(ac){if(!seconds)await ac.resume();return}
  ac=seconds?new OfflineAudioContext(2,48000*seconds,48000):new AudioContext()
  master=ac.createGain();master.gain.value=level
  const comp=ac.createDynamicsCompressor()
  comp.threshold.value=-11;comp.knee.value=11;comp.ratio.value=5
  comp.attack.value=.003;comp.release.value=.137
  const trim=ac.createGain();trim.gain.value=.83
  master.connect(comp);comp.connect(trim);trim.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let v=noise.getChannelData(0)
  for(let j=0;j<v.length;j++)v[j]=Math.random()*2-1
  await Promise.all(['battle','roar','shot','shatter','blast'].map(async k=>tracks[k]=await ac.decodeAudioData(files(k+'.mp3'))))
  const s=ac.createBufferSource();mix=ac.createGain();mix.gain.value=musicLevel;s.buffer=tracks.battle;s.loop=true;s.connect(mix);mix.connect(master);s.start()
 }
 function effect(k,n=0,lane=0){
  if(!ac)return
  const t=clock??ac.currentTime
  // Leave space for the incoming attack cue and the reward confirmation.
  if(k==='warn'||k==='roar'||k==='up')quietUntil=Math.max(quietUntil,t+(k==='warn'?1:k==='roar'?1.45:.43))
  const duck=t<quietUntil&&['fire','kill','hit','shell'].includes(k)?.52:1
  function wave(start,end,dur,vol,kind='sine',delay=0){
   let b,g=ac.createGain(),a=t+delay;vol*=duck
   if(kind!=='noise'){b=ac.createOscillator();b.type=kind;b.frequency.setValueAtTime(start,a);b.frequency.exponentialRampToValueAtTime(end,a+dur);b.connect(g)}
   else{
    b=ac.createBufferSource();b.buffer=noise
    const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(start,a);f.frequency.exponentialRampToValueAtTime(end,a+dur);b.connect(f);f.connect(g)
   }
   g.gain.setValueAtTime(.001,a);g.gain.linearRampToValueAtTime(vol,a+.003);g.gain.exponentialRampToValueAtTime(.0002,a+dur)
   g.connect(master);b.start(a,kind==='noise'?Math.random()*.11:0);b.stop(a+dur+.02)
  }
  function sample(name,vol,rate=1,pan=lane*.35,delay=0,offset=0,dur=0){
   const buf=tracks[name];if(!buf)return;vol*=duck
   const b=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner(),a=t+delay
   g.gain.setValueAtTime(vol,a);p.pan.value=pan;b.buffer=buf;b.playbackRate.value=rate
   b.connect(g);g.connect(p);p.connect(master);b.start(a,offset)
   if(dur>0){g.gain.setValueAtTime(vol,a+dur*.46);g.gain.exponentialRampToValueAtTime(.0001,a+dur);b.stop(a+dur+.01)}
  }
  if(k==='fire'){
   const r=.933+.118*Math.random(),v=[.79,.57,.87,.65,1.01,.78,.37][n],rate=[.89,1.12,.69,.84,.64,.66,1.34][n]*r
   sample('shot',v,rate,lane*.19)
   wave([147,175,162,260,120,122,315][n]*r,79,n===2?.163:.082,.336,'triangle')
   wave(4080*r,337,n===1?.123:.203,n===1?.49:.68,'noise')
   if(n<2)sample('blast',n===1?.33:.52,(n===1?1.73:1.46)*r,lane*.09,.001,.007,n===1?.14:.265)
   if(n===4||n===5){
    sample('blast',n===4?.69:1.15,n===4?1.25:.97,lane*.3,.015,0,n===4?.42:.63)
    if(n===4){sample('shot',.52,.76*r,.44,.026);sample('shatter',.44,1.54,-.43,.132,0,.23)}
   }else if(n===6){
    wave(711,622,.159,.13,'triangle');wave(222,191,.128,.22,'sawtooth')
   }else if(n===1){
    wave(2650,206,.088,.24,'noise',.019)
    if(seq%3===0)sample('shot',.225,.71*r,-lane*.22,.03,.04,.169)
   }else if(n===2){
    wave(2110,87,.304,.16,'sawtooth')
    sample('blast',.55,1.31,lane*.33,.012,0,.53)
   }else if(n===3){
    wave(1504,129,.192,.188,'triangle')
    wave(310,1020,.135,.097,'sawtooth',.016)
   }
   if((seq++%4)===0&&n<2)sample('shatter',.23,.94*r,-.61,.147,.436,.24)
  }else if(k==='cargo'){
   wave(194,641,.229,.125,'triangle');sample('shatter',.27,.67,lane*.61,.217,.46,.183)
  }else if(k==='hit'){
   sample('shatter',.215,1.23+Math.random()*.23,lane*.53,.026,.004,.148)
  }else if(k==='kill'){
   wave(1600,91,.253,.42,'noise',.018)
   wave(240,42,.21,.27,'triangle',.018)
   if(n>2)sample('blast',.46,1.53,lane*.47,.017,.01,.455)
  }else if(k==='shell'||k==='slam'||k==='burst'){
   if(t-lastBlast<.126)return
   lastBlast=t
   sample('blast',k==='burst'?.94:1.34,.887+Math.random()*.151,k==='shell'?-.41:lane*.41)
   wave(137,31,.84,.64)
   sample('shatter',.36,.78,lane*.49,.091)
  }else if(k==='roar')sample('roar',1.78)
  else if(k==='move')wave(536,294,.101,.151)
  else if(k==='swoop'){
   const air=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),pan=ac.createStereoPanner()
   air.buffer=noise;filter.type='bandpass';filter.Q.value=1.48
   filter.frequency.setValueAtTime(335,t);filter.frequency.exponentialRampToValueAtTime(5190,t+.51)
   gain.gain.setValueAtTime(.02,t);gain.gain.exponentialRampToValueAtTime(.59,t+.485);gain.gain.exponentialRampToValueAtTime(.001,t+.55)
   pan.pan.setValueAtTime(lane*.73,t);pan.pan.linearRampToValueAtTime(.06,t+.5)
   air.connect(filter).connect(gain).connect(pan).connect(master);air.start(t);air.stop(t+.56)
  }
  else if(k==='up'||k==='finish'){
   if(k==='up'){wave(7390,860,.173,.73,'noise');wave(191,49,.24,.54)}
   sample('shatter',.94,1.05+Math.random()*.12,lane*.44)
   wave(505,926,.28,.24,'sine',.051);wave(915,1525,.38,.161,'sine',.14)
   if(n===1)for(let i=0;i<2;i++)sample('shot',.44,1.06+i*.28,.61*(2*i-1),.196+i*.083,0,.128)
   if(n===2)sample('blast',.75,.63,-.54,.102,0,.79)
   if(n===3){wave(317,1570,.58,.31,'triangle',.106);sample('shatter',.55,.81,.34,.35,.432,.239)}
  }else if(k==='warn'){for(let j=0;j<3;j++)wave(825,668,.29,.379,'triangle',j*.31)}
  else {wave(121,29,.96,.65);wave(k==='damage'?7200:2700,66,.82,.91,'noise')}
 }
 return {init,effect,music(v){musicLevel=v;if(mix)mix.gain.value=v},volume(v){level=v;if(master)master.gain.value=v},pause(v,delay=0){
   clearTimeout(tail)
   if(!ac||seconds)return
   const act=()=>(v?ac.suspend():ac.resume()).catch(()=>{})
   if(delay)tail=setTimeout(act,delay);else act()
  },
  setTime(t){clock=t},render(){return ac.startRendering()}}
}

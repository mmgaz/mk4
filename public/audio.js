export function makeAudio(){
 let ctx,master,noise,vol=.6;
 function unlock(){try{if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=vol*.65;master.connect(ctx.destination);noise=ctx.createBuffer(1,ctx.sampleRate*.7,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
 function burst(audibleNoise,freq,duration,gain,pan,lowEnd){
  if(!ctx||ctx.state!=='running'||vol===0)return;const t=ctx.currentTime;
  const s=audibleNoise?ctx.createBufferSource():ctx.createOscillator();if(audibleNoise)s.buffer=noise;else{s.type='sine';s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(lowEnd||freq/2,t+duration)}
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(freq*1.3,t);filter.frequency.exponentialRampToValueAtTime(Math.max(60,freq*.29),t+duration);
  const env=ctx.createGain();env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.001,gain),t+.004);env.gain.exponentialRampToValueAtTime(.0001,t+duration);
  const stereo=ctx.createStereoPanner();stereo.pan.value=Math.max(-1,Math.min(1,pan));s.connect(filter);filter.connect(env);env.connect(stereo);stereo.connect(master);s.start(t);s.stop(t+duration+.01);s.onended=()=>{s.disconnect();filter.disconnect();env.disconnect();stereo.disconnect()};
 }
 return {unlock,volume(v){vol=v;if(master)master.gain.value=v*.65},play(kind,level=1,pan=0,slot=0){
  if(kind==='shot'){burst(true,slot?4400:2900,.15,.55*level,pan);burst(false,slot?165:130,.22,.72*level,pan,42)}
  if(kind==='step'){burst(true,820,.10,.24*level,pan);burst(false,94,.105,.22*level,pan,53)}
  if(kind==='reload'){burst(true,3450,.14,.24*level,pan);burst(false,560,.045,.08*level,pan)}
  if(kind==='confirm')burst(false,640,.12,.18*level,pan,920);
 }};
}

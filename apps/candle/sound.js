// The two VoltaFlora renders have different loop lengths. Keep them
// on the audio clock so time lapse never pitches the room up.
const button=document.querySelector('#sound');
let context, master, air, ember, wind, flame;
let enabled=true, paused=false, previous, lastWind=0;
let whispers, lastVoice=-1, wait=0, lastTime=0;

function volume() {
  if(!master) return;
  const audible=enabled && !paused && !document.hidden;
  master.gain.setTargetAtTime(audible ? 1 : 0,context.currentTime,audible ? .18 : .04);
}

function channel(level=0) {
  const node=context.createGain();
  node.gain.value=level;
  node.connect(master);
  return node;
}

function loop(buffer,output) {
  const source=context.createBufferSource();
  source.buffer=buffer;
  source.loop=true;
  source.connect(output);
  source.start();
}

async function load(url) {
  const response=await fetch(url);
  if(!response.ok) throw Error('Cannot load candle audio');
  return context.decodeAudioData(await response.arrayBuffer());
}

async function start() {
  if(!enabled) return;
  if(context) {
    if(context.state==='suspended') await context.resume();
    return;
  }
  context=new AudioContext();
  master=context.createGain();
  master.gain.value=0;
  master.connect(context.destination);
  await context.resume();
  const [room,fire]=await Promise.all([load('audio/haze.mp3'),load('audio/ember.mp3')]);
  flame=fire;
  air=channel();
  ember=channel();
  wind=channel();
  loop(room,air);
  loop(fire,ember);
  const filter=context.createBiquadFilter();
  filter.type='bandpass';
  filter.frequency.value=710;
  filter.Q.value=.72;
  filter.connect(wind);
  loop(fire,filter);
  volume();
  load('audio/whispers.mp3').then(buffer=>{
    whispers=buffer;
    wait=7+Math.random()*12;
  }).catch(error=>console.warn(error));
}

function unlock() {
  start().catch(error=>{
    console.warn(error);
    button.disabled=true;
    button.title='Sound unavailable';
  });
}
document.addEventListener('pointerdown',event=>{
  if(!button.contains(event.target)) unlock();
});
document.addEventListener('pointerup',event=>{
  if(event.pointerType!=='mouse' && !button.contains(event.target)) unlock();
});
document.addEventListener('keydown',event=>{
  if(!event.repeat && event.target!==button) unlock();
});
document.addEventListener('visibilitychange',volume);
button.onclick=()=>{
  enabled=!enabled;
  button.classList.toggle('active',!enabled);
  button.ariaLabel=button.title=enabled?'Mute sound':'Enable sound';
  volume();
  if(enabled) unlock();
};

export function breeze(speed) {
  if(!wind || !enabled || paused) return;
  const t=context.currentTime;
  const level=.32*Math.min(1,speed/1100);
  if(t-lastWind<.03 && level<wind.gain.value) return;
  lastWind=t;
  wind.gain.cancelScheduledValues(t);
  wind.gain.setTargetAtTime(level,t,.025);
  wind.gain.setTargetAtTime(0,t+.07,.13);
}

// Short filtered grains of the same noise patch give each ignition
// or extinction a different attack at the affected wick's position.
function puff(f) {
  const t=context.currentTime;
  const src=context.createBufferSource();
  const tone=context.createBiquadFilter();
  const pan=context.createStereoPanner();
  const amp=channel();
  src.buffer=flame;
  src.playbackRate.value=f.lit ? 1.6 : .84;
  tone.type='bandpass';
  tone.frequency.value=f.lit ? 2300 : 840;
  tone.frequency.exponentialRampToValueAtTime(f.lit ? 540 : 200,t+.31);
  pan.pan.value=f.x/16;
  src.connect(tone).connect(pan).connect(amp);
  amp.gain.linearRampToValueAtTime(.39,t+.018);
  amp.gain.exponentialRampToValueAtTime(.0001,t+.68);
  src.start(t,Math.random()*(flame.duration-2),1);
  src.onended=()=>amp.disconnect();
}

// Seven isolated breaths. The direct sound and its quieter reflection
// share the room's mute and pause envelope, independent of time lapse.
function whisper(t) {
  const index=(lastVoice+1+Math.floor(Math.random()*(lastVoice<0 ? 7 : 6)))%7;
  lastVoice=index;
  const side=(Math.random()<.5 ? -1 : 1)*(.25+.55*Math.random());
  const rate=.78+.26*Math.random();
  for(const echo of [false,true]) {
    const voice=context.createBufferSource();
    const pan=context.createStereoPanner();
    const gain=channel(echo ? .055 : .21);
    voice.buffer=whispers;
    voice.playbackRate.value=rate*(echo ? .94 : 1);
    pan.pan.value=echo ? -side : side;
    voice.connect(pan).connect(gain);
    voice.start(t+(echo ? .26 : 0),index*2.4,2.4);
    voice.onended=()=>gain.disconnect();
  }
}

export function sound(state,hold) {
  const dt=Math.max(0,state.time-lastTime);
  lastTime=state.time;
  if(paused!==hold) {
    paused=hold;
    volume();
  }
  if(!flame) {
    previous??=state.fires.map(f=>f.lit);
    return;
  }
  if(paused) return;
  let power=0;
  const t=context.currentTime;
  for(const f of state.fires) {
    if(enabled && previous?.[f.id]!==f.lit) puff(f);
    if(f.lit) power+=f.heat/70;
  }
  previous=state.fires.map(f=>f.lit);
  if(power && whispers && enabled && !document.hidden && context.state==='running') {
    wait-=dt;
    if(wait<=0) {
      whisper(t);
      wait=36+Math.random()*68;
    }
  }
  air.gain.setTargetAtTime(power ? .18 : .09,t,1.2);
  ember.gain.setTargetAtTime(.085*Math.sqrt(power),t,.12);
}

import assert from 'node:assert/strict'
import {Duel,waves,waveStep,lastStandAt,sealAt,fusionStart,domainTime} from '../src/duel.ts'
import {duelSound} from '../src/duel-sound.ts'
import {closingLines,closingVoice,appeal,appeals,castOrder,closingStep} from '../src/closing.ts'
for(const fps of [24,60,120]){
  const lengths=[10.601,6.506,5.567,1.82,4.27,3.94],shots=[],seen=new Map()
  const dt=1/fps
  for(const retry of [false,true]){
    const plays=[]
    const intro=new Duel(event=>duelSound({play:id=>{
      if(id.startsWith('merge'))plays.push([id,intro.time])
    }},intro.enemy,event),retry)
    for(let n=0;n<5*fps;n++)intro.tick(dt,0,0)
    assert.deepEqual(plays.map(([id])=>id),retry?[]:['mergeVoice','mergeOther'])
    for(const [,time] of plays)assert.ok(time>=fusionStart&&time<fusionStart+dt)
  }
  const cues=[]
  const d=new Duel(event=>cues.push([event,d.time,d.elapsed]),true)
  d.enterDomain()
  for(let i=0;d.transforming&&i<fps*8;i++){
    if(d.elapsed<=lastStandAt)assert.equal(d.height,0)
    else assert.ok(d.height>0)
    if(d.liftSeconds>=1.9)assert.ok(d.height>=2.8&&d.height<=3.2)
    d.tick(dt,0,0)
  }
  assert.ok(!d.transforming)
  assert.deepEqual(cues.map(c=>c[0]),['phase','discard','lastStand','unseal'])
  const start=cues[2][1]
  assert.ok(Math.abs(cues[2][2]-lastStandAt)<dt+1e-7)
  assert.ok(Math.abs(cues[3][1]-start-(sealAt-lastStandAt))<dt+1e-7)
  assert.ok(Math.abs(d.time-start-(domainTime-lastStandAt))<dt+1e-7)
  let time=0
  for(let frame=0;time<23;frame++){
    const i=closingVoice(time)
    if(i>=0){
      if(!shots[i])shots.push({key:closingLines[i],start:frame/fps})
      shots[i].end=(frame+1)/fps
      const line=appeal(time)
      if(line&&!seen.has(line))seen.set(line,frame/fps-shots[i].start)
    }else assert.equal(appeal(time),'')
    time+=closingStep(time,1/fps,lengths[i])
  }
  assert.ok(time>=23)
  assert.deepEqual(shots.map(s=>s.key),['persuade','persuadeWang','persuadeXu','regret','releaseFrogs','schoolLunch'])
  assert.deepEqual(castOrder,[2,1,0])
  assert.deepEqual([...seen.keys()],appeals)
  const cuts=[0,4,6.95,0,2.34,0,1.24,3.60]
  ;[...seen.values()].forEach((t,i)=>assert.ok(Math.abs(t-cuts[i])<2*dt))
  shots.forEach(({start,end},i)=>assert.ok(end-start>=lengths[i]))
}
console.log('Immediate lift, six uncut closing lines and eight appeal captions at 24/60/120 fps OK')
function setup(){
  const sounds=[]
  const mix={play:(id,pan,volume,rate)=>sounds.push({id,pan,volume,rate,t:d.time}),
    variation:key=>mix.play(key)}
  const d=new Duel((event,row)=>duelSound(mix,d.enemy,event,row,d.phase),true)
  return {d,sounds}
}
for(const fps of [24,60,120]){
  for(const phase of [false,true]){
    const {d,sounds}=setup()
    Object.assign(d,{phase,state:'windup',enemy:'volley',wait:.1,duration:.1})
    const shots=[]
    for(let i=0;i<1.47*fps;i++){
      const last=d.blades.at(-1)
      d.tick(1/fps,0,0)
      if(d.blades.length&&d.blades.at(-1)!==last)shots.push(d.time)
    }
    const voices=sounds.filter(s=>/^(sky|ground)Bolt/.test(s.id))
    assert.deepEqual(voices.map(s=>s.id),Array.from({length:phase?3:4},(_,i)=>(phase?'sky':'ground')+'Bolt'+(i+1)))
    assert.deepEqual(voices.map(s=>s.t),shots)
  }
  const {d,sounds}=setup()
  d.enterDomain()
  for(let i=0;i<22*fps;i++)d.tick(1/fps,1,0)
  assert.deepEqual(sounds.map(s=>s.id).filter(id=>id==='skyRain'||id==='skyLand'),['skyRain','skyRain','skyLand'])
}
console.log('Each projectile launch, both sword rains and landing at 24/60/120 fps OK')
for(const fps of [24,60,120]){
  const {d,sounds}=setup()
  Object.assign(d,{energy:100,phase:true,state:'recover',wait:3})
  d.input('roar')
  for(let i=0;i<fps*2;i++)d.tick(1/fps,0,0)
  const chorus=sounds.filter(s=>s.id==='down2')
  assert.equal(chorus.length,waves)
  for(const [i,s] of chorus.entries())assert.ok(Math.abs(s.t-chorus[0].t-i*waveStep)<1/fps+.0001)
  assert.equal(new Set(chorus.map(s=>s.pan)).size,waves)
}
for(const [move,voice,fx] of [['cone','battleSlash','slash'],['dash','battleDash','longSword'],['sweep','battleSpin','longSword'],['spin','battleSpin','longSword']]){
  for(const guarded of [true,false]){
    const {d,sounds}=setup()
    Object.assign(d,{state:'windup',enemy:move,wait:.001,duration:.54,target:{...d.boss},recovery:guarded?3:0})
    d.player.z=d.boss.z+2
    for(let i=0;i<(move==='spin'?105:15);i++)d.tick(1/60,0,0)
    const count=id=>sounds.filter(s=>s.id===id).length
    assert.equal(count(voice),1,move)
    assert.equal(count(fx),move==='spin'?2:1,move)
    assert.equal(count('impact'),guarded?0:move==='spin'?2:1,move)
    assert.equal(d.hp<100,!guarded)
  }
}
console.log('Five frog rows at 24/60/120 fps, dash, slash, sweep, spin and protected hit checks OK')
for(const fps of [30,60,120]){
  const setupPlayer=(range=2)=>{
    const {d,sounds}=setup()
    Object.assign(d,{energy:100,state:'recover',wait:10,duration:10})
    d.player.z=d.boss.z+range
    return {d,sounds,ids:()=>sounds.map(s=>s.id),step:seconds=>{
      for(let i=0;i<Math.round(seconds*fps);i++)d.tick(1/fps,0,0)
    }}
  }
  {
    const {d,ids,step}=setupPlayer()
    for(let i=0;i<3;i++){d.input('bat');step(.6)}
    assert.deepEqual(ids(),['thud','thud','crack'])
    step(1);d.input('bat');step(.5)
    assert.deepEqual(ids(),['thud','thud','crack','thud'])
  }
  {
    const {d,ids,step}=setupPlayer(8)
    d.input('bat');step(.5)
    assert.deepEqual(ids(),[])
    d.input('throw');step(.28)
    assert.deepEqual(ids(),[])
    step(.12)
    assert.deepEqual(ids(),['egg'])
    d.boss.x+=4
    step(.6)
    assert.deepEqual(ids(),['egg'])
    d.energy=0;d.input('throw');step(.9)
    assert.deepEqual(ids(),['egg'])
  }
  {
    const {d,ids,step}=setupPlayer(10)
    d.input('throw');step(.75)
    d.input('bat');step(.3)
    assert.deepEqual(ids(),['egg','eggHit'])
    d.input('roll');step(.47)
    d.input('roll');step(.25)
    assert.deepEqual(ids(),['egg','eggHit','dodge'])
    step(.25);d.input('roll');step(.1)
    assert.deepEqual(ids(),['egg','eggHit','dodge','dodge'])
  }
}
console.log('Combo, reset, missed swings, release timing, moving target, delayed impact, low energy and roll cooldown OK')

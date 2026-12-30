import assert from 'node:assert/strict'
import {Duel,waves,waveStep} from '../src/duel.ts'
import {duelSound} from '../src/duel-sound.ts'
function setup(){
  const sounds=[]
  const mix={play:(id,pan,volume,rate)=>sounds.push({id,pan,volume,rate,t:d.time}),
    variation:key=>mix.play(key)}
  const d=new Duel((event,row)=>duelSound(mix,d.enemy,event,row),true)
  return {d,sounds}
}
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

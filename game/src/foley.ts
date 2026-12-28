// Only gameplay sounds pass through the effects bus. The master also
// carries the score, so mute still applies to the whole game.
export class Foley {
  ctx?:AudioContext
  master?:GainNode
  bus?:GainNode
  muted=false
  private noise?:AudioBuffer
  start(){
    if (!this.ctx && window.AudioContext) {
      const c=this.ctx=new AudioContext()
      this.master=c.createGain()
      this.bus=c.createGain()
      this.bus.connect(this.master).connect(c.destination)
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    }
    this.volume()
    if(this.ctx?.state!=='running')void this.ctx?.resume().catch(()=>{})
  }
  volume(){if(this.master)this.master.gain.value=this.muted?0:.48}
  effects(enabled:boolean){
    if(this.bus&&this.ctx)this.bus.gain.setTargetAtTime(enabled?1:0,this.ctx.currentTime,.012)
  }
  hit(freq:number,duration:number,level:number,delay=0,noise=false,end=freq){
    const c=this.ctx
    if (!c||!this.bus||this.muted)return
    const t=c.currentTime+delay
    const g=c.createGain()
    g.gain.setValueAtTime(.001,t)
    g.gain.linearRampToValueAtTime(level,t+.01)
    g.gain.exponentialRampToValueAtTime(.0001,t+duration)
    g.connect(this.bus)
    if(noise){
      const src=c.createBufferSource(),filter=c.createBiquadFilter()
      src.buffer=this.noise!
      src.loop=true
      filter.type='lowpass'
      filter.frequency.value=freq
      src.connect(filter).connect(g)
      src.start(t);src.stop(t+duration)
    }else{
      const src=c.createOscillator()
      src.frequency.setValueAtTime(freq,t)
      src.frequency.exponentialRampToValueAtTime(end,t+duration)
      src.connect(g);src.start(t);src.stop(t+duration)
    }
  }
  // A short filtered noise sweep behind one ear.
  rasp(side:number){
    const c=this.ctx
    if(!c||!this.bus||!this.noise||this.muted)return
    const t=c.currentTime
    const src=c.createBufferSource(),eq=c.createBiquadFilter(),g=c.createGain(),pan=c.createStereoPanner()
    src.buffer=this.noise;src.loop=true
    eq.type='bandpass';eq.Q.value=2.4
    eq.frequency.setValueAtTime(550,t)
    eq.frequency.exponentialRampToValueAtTime(2100,t+.39)
    eq.frequency.exponentialRampToValueAtTime(325,t+1.37)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.21)
    g.gain.linearRampToValueAtTime(.032,t+.51);g.gain.linearRampToValueAtTime(.12,t+.68)
    g.gain.exponentialRampToValueAtTime(.001,t+1.4)
    pan.pan.setValueAtTime(side*.94,t);pan.pan.linearRampToValueAtTime(-side*.36,t+1.35)
    src.connect(eq).connect(g).connect(pan).connect(this.bus)
    src.start(t);src.stop(t+1.41)
  }
  step(){this.hit(560,.19,.31,0,true);this.hit(98,.1,.085,0,false,46)}
  alarm(id:number){
    if(id===0)for(const t of [0,.21]){
      this.hit(1270,.48,.16,t)
      this.hit(2642,.26,.06,t)
    }
    if(id===1){this.hit(447,.2,.21,0,false,246);this.hit(2300,.08,.14,0,true)}
    if(id===2){this.hit(760,1.9,.5,0,true);this.hit(177,1.6,.12,0,false,44)}
    if(id===3){this.hit(2300,.85,.55,0,true);this.hit(208,1.1,.35,0,false,33)}
  }
  click(){this.hit(1900,.2,.24,0,true);this.hit(175,.13,.18,.05,false,64)}
}

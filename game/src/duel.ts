// Lock-on combat is simulated independently of frame rate, rendering and audio.
export type Action='bat'|'throw'|'roar'|'roll'
export type Event=Action|'strike'|'hurt'|'hit'|'break'|'fusion'|'charge'|'win'|'phase'|'bolt'
type P={x:number,z:number}
export const distance=(a:P,b:P)=>Math.hypot(a.x-b.x,a.z-b.z)
const copy=(p:P)=>({x:p.x,z:p.z})
function move(p:P,x:number,z:number,r=10.8){
  p.x+=x;p.z+=z
  const len=Math.hypot(p.x,p.z)
  if(len>r){p.x*=r/len;p.z*=r/len}
}
export class Duel{
  player={x:0,z:6}
  boss={x:0,z:-2}
  target={x:0,z:0}
  time=0
  hp=100
  readonly maxLife:number=810
  life=this.maxLife
  energy=60
  action:Action|null=null
  anim=0
  chain=0
  direction={x:0,z:1}
  blades:{x:number,z:number,vx:number,vz:number}[]=[]
  private fired=0
  enemy:'cone'|'dash'|'volley'|'sweep'|'fall'|'quake'='sweep'
  state:'advance'|'windup'|'recover'|'stagger'|'rushing'|'firing'='advance'
  duration=1.25
  wait=1.25
  iframes=0
  hurt=0
  spark=0
  roar=0
  roll=0
  hitstop=0
  deadTime=0
  phase=false
  shots:{from:P,to:P,t:number,total:number}[]=[]
  private dx=0
  private dz=0
  private combo=0
  private cycle=0
  private queued:Action|null=null
  private buffer=0
  private connect=false
  private cue:(e:Event)=>void
  constructor(cue:(e:Event)=>void,retry=false){
    this.cue=cue
    if(retry)this.time=6
  }
  get fighting(){return this.time>=6&&this.hp>0&&this.life>0}
  get range(){return distance(this.player,this.boss)}
  get radius(){return this.enemy==='cone'?5.1:this.enemy==='fall'?2.65:this.enemy==='sweep'?4.45:6.4}
  input(a:Action){
    if(this.fighting){this.queued=a;this.buffer=.21}
  }
  private begin(state:Duel['state'],duration:number){
    this.state=state;this.wait=this.duration=duration
  }
  private wound(amount:number,dx:number,dz:number){
    if(this.iframes>0||this.hp<=0)return
    this.hp=Math.max(0,this.hp-amount)
    this.iframes=.64;this.hurt=.44
    move(this.player,dx*.93,dz*.93)
    this.cue('hurt')
  }
  private telegraph(range:number){
    const pattern=range>5?['volley','dash','fall'] as const:
      ['cone','dash','volley','quake','cone','sweep','fall'] as const
    this.enemy=pattern[this.cycle++%pattern.length]
    const b=this.boss,p=this.player,r=Math.max(.001,this.range)
    this.direction={x:(p.x-b.x)/r,z:(p.z-b.z)/r}
    this.target=copy(this.enemy==='fall'?p:b)
    if(this.enemy==='dash'){
      const d=Math.min(r+3,12)
      move(this.target,this.direction.x*d,this.direction.z*d,10.35)
      const length=Math.max(.001,distance(this.target,b))
      this.direction={x:(this.target.x-b.x)/length,z:(this.target.z-b.z)/length}
    }
    const timing={cone:.74,dash:1,volley:.78,sweep:.98,fall:1.16,quake:1.22}
    this.begin('windup',timing[this.enemy]*(this.phase?.84:1))
    this.cue('charge')
  }
  private damage(amount:number){
    if(this.life<=0)return
    this.life=Math.max(0,this.life-amount)
    this.energy=Math.min(100,this.energy+(this.action==='roar'?0:amount*.255))
    this.hitstop=.048;this.spark=.19
    this.cue('hit')
    if(!this.life){this.cue('win');this.shots=[];this.blades=[];return}
    if(!this.phase&&this.life<=this.maxLife/2){
      this.phase=true;this.begin('stagger',1.1);this.cue('phase')
    }
  }
  tick(dt:number,horizontal:number,forward:number){
    if(!this.hp||!this.life){this.deadTime+=dt;return}
    if(this.hitstop>0){this.hitstop-=dt;return}
    const before=this.time
    this.time+=dt
    if(before<3.4&&this.time>=3.4)this.cue('fusion')
    if(!this.fighting)return
    const p=this.player,b=this.boss,range=Math.max(.01,this.range)
    const fx=(b.x-p.x)/range,fz=(b.z-p.z)/range
    const len=Math.max(1,Math.hypot(horizontal,forward))
    const vx=(fx*forward-fz*horizontal)/len,vz=(fz*forward+fx*horizontal)/len
    this.iframes-=dt;this.spark-=dt;this.hurt-=dt;this.roll-=dt;this.roar-=dt
    this.combo-=dt
    if(this.queued&&(!this.action||(this.queued==='roll'&&this.anim>.21&&this.action!=='roll'))){
      const a=this.queued
      if((a!=='roll'||this.roll<=0)&&(a!=='roar'||this.energy>=60)){
        this.queued=null;this.action=a;this.anim=0;this.connect=false
        if(a==='bat'){
          this.chain=this.combo>0?(this.chain+1)%3:0
          this.combo=.94
        }else if(a==='roll'){
          this.dx=(vx||vz)?vx:-fx;this.dz=(vx||vz)?vz:-fz
          this.roll=.78;this.iframes=.37
        }else if(a==='roar'){
          this.blades=[];this.energy-=60;this.roar=.78;this.iframes=.68
          if(range<8.8){this.damage(62);this.begin('stagger',1.24);this.cue('break')}
        }
        this.cue(a)
      }
    }
    this.buffer-=dt
    if(this.buffer<=0)this.queued=null
    this.anim+=dt
    if(this.action==='roll')move(p,this.dx*dt*10,this.dz*dt*10)
    else{
      const speed=(this.action?2.9:5.45)*dt
      move(p,vx*speed,vz*speed)
    }
    if(this.action==='bat'&&!this.connect&&this.anim>=.172){
      this.connect=true
      if(this.range<3.48){
        this.damage([23,28,46][this.chain])
        if(this.chain===2)move(b,fx*.24,fz*.24,9.8)
      }
    }
    if(this.action==='throw'&&!this.connect&&this.anim>=.19){
      this.connect=true
      this.shots.push({from:copy(p),to:copy(b),total:Math.max(.17,this.range/17),t:0})
    }
    if(this.action&&this.anim>({bat:this.chain===2?.52:.37,roar:.74,throw:.58,roll:.36})[this.action])this.action=null
    for(let i=this.shots.length-1;i>=0;i--){
      const shot=this.shots[i]
      shot.t+=dt
      if(shot.t<shot.total)continue
      this.shots.splice(i,1)
      if(distance(shot.to,b)<2.95)this.damage(18)
    }
    if(!this.life)return
    for(let i=this.blades.length-1;i>=0;i--){
      const sword=this.blades[i]
      sword.x+=sword.vx*dt;sword.z+=sword.vz*dt
      if(distance(p,sword)<.67){
        this.wound(this.phase?15:12,sword.vx/9,sword.vz/9)
        this.blades.splice(i,1)
      }else if(Math.hypot(sword.x,sword.z)>12)this.blades.splice(i,1)
    }
    this.wait-=dt
    const rest=this.phase?.56:.91
    if(this.state==='advance'){
      if(range>2.5)move(b,-fx*dt*(this.phase?3.25:2.36),-fz*dt*(this.phase?3.25:2.36),9.7)
      if(this.wait<=0)this.telegraph(this.range)
    }else if(this.state==='rushing'){
      const d=distance(b,this.target),step=Math.min(d,dt*24)
      move(b,this.direction.x*step,this.direction.z*step,10.35)
      if(this.range<1.41)this.wound(this.phase?30:24,this.direction.x,this.direction.z)
      if(d<=step+.01||this.wait<=0)this.begin('recover',rest)
    }else if(this.state==='firing'){
      const delay=this.phase?.29:.37
      if(this.fired<(this.phase?6:4)&&this.duration-this.wait>=delay*this.fired){
        this.fired++
        const speed=this.phase?10:8.5
        this.blades.push({...copy(b),vx:-fx*speed,vz:-fz*speed})
        this.cue('bolt')
      }
      if(this.wait<=0)this.begin('recover',rest)
    }else if(this.wait<=0&&this.state==='windup'){
      this.cue('strike')
      if(this.enemy==='dash')this.begin('rushing',.56)
      else if(this.enemy==='volley'){
        this.fired=0;this.begin('firing',this.phase?1.7:1.39)
      }else{
        const frontal=-(fx*this.direction.x+fz*this.direction.z)
        if(distance(this.target,p)<this.radius&&(this.enemy!=='cone'||frontal>=.5))
          this.wound(this.phase?26:20,-fx,-fz)
        this.begin('recover',rest)
      }
    }else if(this.wait<=0)this.begin('advance',this.phase?.68:1.05)
    if(this.range<1.59&&this.state!=='rushing'){
      const gap=1.59-this.range
      move(p,-fx*gap,-fz*gap)
      if(this.range<1.58)move(b,fx*gap,fz*gap)
    }
  }
}

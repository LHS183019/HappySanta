// Lock-on combat is simulated independently of frame rate, rendering and audio.
export type Action='bat'|'throw'|'roar'|'roll'
type Hit='hit'|'batHit'|'eggHit'
export type Event=Action|Hit|'strike'|'hurt'|'break'|'fusionStart'|'fusion'|'charge'|'win'|'phase'|'bolt'|'discard'|'lastStand'|'unseal'|'summon'|'land'|'spinReturn'
export const fusionStart=.36
export const powerCost={bat:0,throw:20,roar:60,roll:0}
export const summonCost=70
const basicDamage=23
export const releaseAt=.31
export const domainTime=7.2,dropAt=2.1,lastStandAt=2.64,sealAt=4.65
export const waves=5,firstContact=.88,waveStep=.22
export const rollWindow=.36
export const spokes=16
export const wheelAngle=(time:number,i:number)=>time*.58+i*2*Math.PI/spokes
const patternII=['volley','rain','volley','rain','plunge'] as const
const ease=(n:number)=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x)}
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
  readonly maxLife:number=1750
  life=this.maxLife
  energy=0
  charging=false
  shortfall=0
  action:Action|null=null
  anim=0
  chain=0
  direction={x:0,z:1}
  blades:{x:number,y:number,z:number,vx:number,vy:number,vz:number,slot:number}[]=[]
  marks:P[]=[]
  summons:{from:P,start:number,hits:number,heading:number}[]=[]
  private fired=0
  enemy:'cone'|'dash'|'volley'|'sweep'|'fall'|'quake'|'rain'|'plunge'|'spin'='sweep'
  state:'advance'|'windup'|'recover'|'stagger'|'rushing'|'firing'|'domain'|'spinning'|'ascending'='advance'
  duration=1.25
  wait=1.25
  private recovery=0
  private rushes=0
  private dashHit=false
  private spinHit=-1
  private melee=0
  private ranged=0
  get specialCost(){return this.phase?summonCost:powerCost.roar}
  cost(a:Action){return a==='roar'?this.specialCost:powerCost[a]}
  hurt=0
  spark=0
  roar=0
  roll=0
  hitstop=0
  deadTime=0
  phase=false
  get liftSeconds(){return this.transforming?Math.max(0,this.elapsed-lastStandAt):0}
  shots:{from:P,origin?:{x:number,y:number,z:number},to:P,t:number,total:number}[]=[]
  private dx=0
  private dz=0
  private combo=0
  private cycle=0
  private queued:Action|null=null
  private buffer=0
  private connect=false
  private cue:(e:Event,index?:number)=>void
  constructor(cue:(e:Event,index?:number)=>void,retry=false){
    this.cue=cue
    if(retry)this.time=6
  }
  get transforming(){return this.state==='domain'}
  get elapsed(){return this.duration-this.wait}
  get airborne(){
    return this.phase&&(this.transforming||this.state==='ascending'||
      this.cycle<=patternII.indexOf('plunge')||(this.enemy==='plunge'&&this.state==='windup'))
  }
  get height(){
    if(!this.phase)return 0
    if(this.transforming){
      const hover=Math.max(0,this.liftSeconds-1.9)
      return 3*ease(this.liftSeconds/1.9)+.18*ease(hover)*Math.sin(hover*2.6)
    }
    if(this.state==='ascending')return 3*ease(this.elapsed/this.duration)
    if(this.enemy==='plunge'&&this.state==='windup')
      return (3+4.2*ease(this.elapsed/.94))*ease(this.wait/.41)
    return this.airborne?3+.23*Math.sin(this.time*2.6):0
  }
  get fighting(){return !this.transforming&&this.time>=6&&this.hp>0&&this.life>0}
  get range(){return distance(this.player,this.boss)}
  get dashRadius(){return this.phase?2.2:1.95}
  get meleeReach(){return this.phase?6.25:5.1}
  get radius(){
    switch(this.enemy){
      case 'fall':return 3.55
      case 'cone':return this.meleeReach
      case 'sweep':return 4.45
      case 'rain':return 3.05
      case 'spin':return 5.65
      case 'plunge':return 10.85
      default:return 6.4
    }
  }
  enterDomain(){
    if(this.phase)return
    this.melee=0;this.phase=true;this.life=this.maxLife/2;this.cycle=0
    this.action=this.queued=null;this.charging=false;this.shots=[];this.blades=[]
    this.recovery=this.hurt=this.spark=this.roar=this.combo=this.shortfall=this.hitstop=this.roll=0
    this.enemy='volley'
    this.begin('domain',domainTime);this.cue('phase')
  }
  input(a:Action){
    if(!this.fighting)return
    if(this.energy<this.cost(a)){this.shortfall=.76;return}
    this.queued=a;this.buffer=.21
  }
  private begin(state:Duel['state'],duration:number){
    this.state=state;this.wait=this.duration=duration
  }
  private wound(amount:number,dx:number,dz:number,plunge=false){
    if(this.hp<=0)return
    if(plunge?this.action==='roll':this.recovery>0||(this.action==='roll'&&this.anim<=.18))return
    this.charging=false
    this.hp=Math.max(0,this.hp-amount)
    this.recovery=.38;this.hurt=.44
    move(this.player,dx*.93,dz*.93)
    this.cue('hurt')
  }
  private lockDash(){
    const b=this.boss,p=this.player,r=Math.max(.001,this.range)
    this.target=copy(b)
    const d=Math.min(r+3,this.phase?21:16)
    move(this.target,(p.x-b.x)*d/r,(p.z-b.z)*d/r,10.35)
    const length=Math.max(.001,distance(this.target,b))
    this.direction={x:(this.target.x-b.x)/length,z:(this.target.z-b.z)/length}
  }
  private telegraph(range:number,follow=false){
    if(follow)this.enemy='dash'
    else if(this.phase&&this.cycle<5)this.enemy=patternII[this.cycle++]
    else if(this.phase){
      // Finish a close-range sequence before taking flight, even if the
      // player keeps retreating. A chase never replaces the next aerial turn.
      this.enemy=range>4.85?'dash':this.enemy==='cone'||this.melee===2?'spin':'cone'
      if(this.melee>=3)this.enemy='dash'
      this.melee++
    }else if(range>4.2){
      this.enemy=(['dash','volley','dash','fall'] as const)[this.ranged++%4]
    }else{
      this.enemy=(['cone','sweep','cone','quake','fall','volley'] as const)[this.cycle++%6]
    }
    if(!follow)this.rushes=0
    const b=this.boss,p=this.player,r=Math.max(.001,this.range)
    this.direction={x:(p.x-b.x)/r,z:(p.z-b.z)/r}
    this.target=copy(this.enemy==='fall'?p:b)
    if(this.enemy==='rain'){
      this.marks=[copy(p)]
      const offset=this.time*.83
      for(let i=0;i<4;i++){
        const a=offset+i*Math.PI/2
        this.marks.push({x:p.x+4.32*Math.sin(a),z:p.z+4.32*Math.cos(a)})
      }
    }
    if(this.enemy==='plunge')this.blades=[]
    if(this.enemy==='dash')this.lockDash()
    const timing={cone:this.phase?.49:.54,dash:follow?.72:this.phase?.81:.94,volley:this.phase?.73:.78,
      sweep:1.09,fall:1.16,quake:1.22,spin:1.12,rain:1.31,plunge:1.92}
    this.begin('windup',timing[this.enemy])
    this.cue('charge')
  }
  private damage(amount:number,source:Hit='hit'){
    if(this.life<=0)return
    this.life=Math.max(0,this.life-amount)
    this.hitstop=this.phase?0:.048;this.spark=.19
    this.cue(source,source==='batHit'?this.chain:undefined)
    if(!this.life){this.cue('win');this.shots=[];this.blades=[];return}
    if(!this.phase&&this.life<=this.maxLife/2){
      this.enterDomain()
    }
  }
  tick(dt:number,horizontal:number,forward:number,held=false,wallDt=dt){
    if(!this.hp||!this.life){this.deadTime+=dt;return}
    if(this.hitstop>0){this.hitstop-=dt;return}
    const before=this.time
    this.time+=this.transforming?wallDt:dt
    if(before<fusionStart&&this.time>=fusionStart)this.cue('fusionStart')
    if(before<3.4&&this.time>=3.4)this.cue('fusion')
    if(this.transforming){
      const prev=this.elapsed
      this.wait-=dt
      if(prev<dropAt&&this.elapsed>=dropAt)this.cue('discard')
      if(prev<lastStandAt&&this.elapsed>=lastStandAt)this.cue('lastStand')
      if(prev<sealAt&&this.elapsed>=sealAt)this.cue('unseal')
      if(this.wait<=0)this.begin('advance',.85)
      return
    }
    if(!this.fighting)return
    const p=this.player,b=this.boss,range=Math.max(.01,this.range)
    const fx=(b.x-p.x)/range,fz=(b.z-p.z)/range
    const len=Math.max(1,Math.hypot(horizontal,forward))
    const vx=(fx*forward-fz*horizontal)/len,vz=(fz*forward+fx*horizontal)/len
    this.recovery-=dt;this.spark-=dt;this.hurt-=dt;this.roll-=dt;this.roar-=dt
    this.combo-=dt;this.shortfall-=dt
    if(this.queued&&(!this.action||(this.queued==='roll'&&this.anim>(this.action==='throw'?releaseAt:.21)&&this.action!=='roll'))){
      const a=this.queued
      if((a!=='roll'||this.roll<=0)&&this.energy>=this.cost(a)){
        this.energy-=this.cost(a);this.shortfall=0
        this.queued=null;this.action=a;this.anim=0;this.connect=false
        if(a==='bat'){
          this.chain=this.combo>0?(this.chain+1)%3:0
          this.combo=.94
        }else if(a==='roll'){
          this.dx=(vx||vz)?vx:-fx;this.dz=(vx||vz)?vz:-fz
          this.roll=.78
        }else if(a==='roar'){
          this.roar=.78
          if(this.phase){
            this.summons.push({from:copy(p),start:this.time,hits:0,heading:Math.atan2(fx,fz)})
          }else{
            if(range<8.8){
              this.damage(62)
              if(!this.fighting)return
              this.begin('stagger',1.24);this.cue('break')
            }
          }
        }
        if(a!=='throw')this.cue(a==='roar'&&this.phase?'summon':a)
      }
    }
    this.buffer-=dt
    if(this.buffer<=0)this.queued=null
    this.charging=held&&!this.action&&this.hurt<=0&&this.energy<100
    if(this.charging)this.energy=Math.min(100,this.energy+dt*24)
    this.anim+=dt
    if(this.action==='roll')move(p,this.dx*dt*10,this.dz*dt*10)
    else{
      const speed=(this.charging?.86:this.action?2.9:5.45)*dt
      move(p,vx*speed,vz*speed)
    }
    if(this.action==='bat'&&!this.connect&&this.anim>=.172){
      this.connect=true
      if(!this.airborne&&this.range<3.48){
        this.energy=Math.min(100,this.energy+10)
        this.damage([basicDamage,28,46][this.chain],'batHit')
        if(!this.fighting)return
        if(this.chain===2&&!this.phase)move(b,fx*.24,fz*.24,9.8)
      }
    }
    if(this.action==='throw'&&!this.connect&&this.anim>=releaseAt){
      this.connect=true
      this.shots.push({from:copy(p),to:copy(b),total:Math.max(.17,this.range/17),t:0})
      this.cue('throw')
    }
    if(this.action&&this.anim>({bat:this.chain===2?.52:.37,roar:.74,throw:.69,roll:rollWindow})[this.action])this.action=null
    for(let i=this.shots.length-1;i>=0;i--){
      const shot=this.shots[i]
      shot.t+=dt
      if(shot.t<shot.total)continue
      this.shots.splice(i,1)
      if(distance(shot.to,b)<2.95)this.damage(basicDamage,'eggHit')
      if(!this.fighting)return
    }
    for(const wave of this.summons){
      // The cast already announced row zero. Use the same clock as domain.ts for rows 1–4.
      for(let row=1;row<waves;row++){
        const at=wave.start+row*waveStep
        if(before<at&&this.time>=at)this.cue('summon',row)
      }
      if(this.time-wave.start>=firstContact+wave.hits*waveStep){
        wave.hits++;this.damage(17*1.5)
        if(!this.life)return
      }
    }
    if(this.summons[0]?.hits===waves)this.summons.shift()
    for(let i=this.blades.length-1;i>=0;i--){
      const sword=this.blades[i]
      sword.x+=sword.vx*dt;sword.z+=sword.vz*dt
      sword.y=Math.max(1,sword.y+sword.vy*dt)
      if(sword.y<2&&distance(p,sword)<(this.phase?.84:.67)){
        this.wound(this.phase?15:12,sword.vx/9,sword.vz/9)
        this.blades.splice(i,1)
      }else if(Math.hypot(sword.x,sword.z)>15)this.blades.splice(i,1)
    }
    this.wait-=dt
    const rest=this.phase?.63:.91
    if(this.state==='windup'&&this.enemy==='dash')this.lockDash()
    if(this.state==='advance'){
      if(!this.airborne&&range>2.5)move(b,-fx*dt*(this.phase?3.65:2.36),-fz*dt*(this.phase?3.65:2.36),9.7)
      if(this.wait<=0)this.telegraph(this.range)
    }else if(this.state==='ascending'){
      if(range>3.2||b.x*fx+b.z*fz<0)move(b,-b.x*dt*.82,-b.z*dt*.82)
      if(this.wait<=0){this.cycle=this.melee=0;this.begin('advance',.36)}
    }else if(this.state==='spinning'){
      if(this.elapsed-dt<this.duration/2&&this.elapsed>=this.duration/2)this.cue('spinReturn')
      const turn=Math.min(1,Math.floor(2*this.elapsed/this.duration))
      if(turn!==this.spinHit&&this.range<this.radius){this.spinHit=turn;this.wound(16,-fx,-fz)}
      if(this.wait<=0)this.begin('recover',1.52)
    }else if(this.state==='rushing'){
      const d=distance(b,this.target),step=Math.min(d,dt*(this.phase?29:24))
      const {x,z}=this.direction
      const along=Math.max(0,Math.min(step,(p.x-b.x)*x+(p.z-b.z)*z))
      if(!this.dashHit&&Math.hypot(p.x-b.x-along*x,p.z-b.z-along*z)<this.dashRadius){
        this.dashHit=true;this.wound(this.phase?30:24,x,z)
      }
      move(b,x*step,z*step,10.35)
      if(d<=step+.01||this.wait<=0){
        this.rushes++
        if(this.rushes<3&&this.range>this.meleeReach)this.telegraph(this.range,true)
        else this.begin('recover',rest)
      }
    }else if(this.state==='firing'){
      const delay=this.phase?.57:.37
      if(this.fired<(this.phase?3:4)&&this.elapsed>=delay*this.fired){
        if(this.phase)this.salvo()
        else this.blades.push({...copy(b),y:1,vx:-fx*10.625,vy:0,vz:-fz*10.625,slot:-1})
        this.cue('bolt',this.fired++)
      }
      if(this.wait<=0)this.begin('recover',rest)
    }else if(this.wait<=0&&this.state==='windup'){
      this.cue(this.enemy==='plunge'?'land':'strike')
      if(this.enemy==='dash'){this.dashHit=false;this.begin('rushing',this.phase?.78:.7)}
      else if(this.enemy==='volley'){
        this.fired=0;this.begin('firing',this.phase?1.57:1.39)
      }else if(this.enemy==='spin'){
        this.spinHit=-1;this.begin('spinning',1.68)
      }else if(this.enemy==='plunge'){
        this.wound(38,-fx,-fz,true);this.begin('recover',1.64)
      }else{
        const frontal=-(fx*this.direction.x+fz*this.direction.z)
        const hit=this.enemy==='rain'?this.marks.some(m=>distance(m,p)<this.radius):
          distance(this.target,p)<this.radius&&(this.enemy!=='cone'||frontal>=.5)
        if(hit)this.wound(this.phase?26:20,-fx,-fz)
        this.begin('recover',rest)
      }
    }else if(this.wait<=0){
      if(this.phase&&(this.enemy==='spin'||this.melee>=3)){
        this.begin('ascending',1.32)
      }else this.begin('advance',this.phase?(this.airborne?.35:.78):1.05)
    }
    if(this.range<1.59&&this.state!=='rushing'){
      // Keep the windup anchored, even when a roll pushes into the boss.
      const d=this.range,gap=1.59-d
      const nx=d>.001?(b.x-p.x)/d:fx,nz=d>.001?(b.z-p.z)/d:fz
      move(p,-nx*gap,-nz*gap)
      if(this.range<1.58&&this.state!=='spinning'&&this.state!=='windup')move(b,nx*gap,nz*gap)
    }
  }
  // Launch from the same rotating sockets drawn behind the boss. The centre
  // blade locks onto the player's current position, the others bracket it.
  private salvo(){
    const b=this.boss,p=this.player,heading=Math.atan2(p.x-b.x,p.z-b.z)
    const dx=Math.sin(heading),dz=Math.cos(heading)
    const flight=Math.max(.55,this.range/11)
    for(let j=-1;j<=1;j++){
      const slot=(this.fired+5*j+spokes)%spokes
      const a=wheelAngle(this.time,slot)
      const lateral=-Math.sin(a)*2.72
      const x=b.x+dz*lateral-dx*1.45,z=b.z-dx*lateral-dz*1.45
      const y=this.height+3.65+Math.cos(a)*2.72
      this.blades.push({x,y,z,slot,vx:(p.x+dz*j*2.24-x)/flight,vz:(p.z-dx*j*2.24-z)/flight,vy:(1-y)/flight})
    }
  }
}

import {cause} from './failure-lines.ts'
import {portals,suites,westEdge} from './plant.ts'
import {within,wings} from './annex.ts'
type Point = { x: number; z: number }
type Box = Point & { w: number; d: number; kind: string; low?:boolean }
import {radii,parcelsAt} from './setting.ts'
type Player = Point & { crouching?:boolean; moving: boolean; running: boolean; hidden: boolean }
type Girl = Point & { yaw: number; visible: boolean; action: string; opening?:number; latch?:Box }

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const copy = (p: Point) => ({ x: p.x, z: p.z })
const face = (g: Girl, p: Point) => { g.yaw = Math.atan2(p.x - g.x, p.z - g.z) }
const girl = (x: number, z: number): Girl => ({ x, z, yaw: 0, visible: false, action: 'idle' })
export const chaseSpeed=5.5
const RADIUS = 3.2
// A half-metre lattice covering both chapters. Each floor clips its own
// boundary so a path can never leave the manor via the wider factory grid.
const WIDTH = (100-westEdge)*2+1
const SIZE = WIDTH * 125
const point = (i: number) => ({ x: (i % WIDTH) / 2 + westEdge, z: Math.floor(i / WIDTH) / 2 - 31 })
const factoryMap = (boxes: Box[]) => boxes.some(b => b.kind === 'gate' && b.x === 20)

// A segment clipped against an expanded box. Use zero margin for sight,
// a body-sized margin for navigation, including shortcuts through corners.
export function blocked(a: Point, b: Point, box: Box, margin: number) {
  const x = box.x - a.x, z = box.z - a.z
  const w = box.w / 2 + margin, d = box.d / 2 + margin
  const dx = b.x - a.x, dz = b.z - a.z
  let lo = 0, hi = 1
  if (dx === 0) {
    if (Math.abs(x) > w) return false
  } else {
    lo = Math.max(lo, (x - Math.sign(dx) * w) / dx)
    hi = Math.min(hi, (x + Math.sign(dx) * w) / dx)
    if (lo > hi) return false
  }
  if (dz === 0) return Math.abs(z) <= d
  return Math.max(lo, (z - Math.sign(dz) * d) / dz) <= Math.min(hi, (z + Math.sign(dz) * d) / dz)
}

export const lowCover=(b:Box)=>!!b.low||b.kind==='desk'||b.kind==='press'||b.kind==='lever'
export class Floor {
  private walls: Box[] = []
  private open = new Uint8Array(SIZE)
  private prev = new Int32Array(SIZE)
  private queue = new Int32Array(SIZE)

  rebuild(boxes: Box[], stage: number) {
    const wide = factoryMap(boxes)
    const left = wide ? westEdge : -12, right = wide ? 100 : 60
    this.walls = boxes.filter(b => b.kind!=='opened' && (b.kind !== 'gate' || stage < (b.x < 24 ? 1 : 2)))
    for (let i = 0; i < SIZE; i++) {
      const p = point(i)
      this.open[i] = +(p.x > left && p.x < right && within(p.x,p.z,!wide) && this.clear(p, p, .32))
    }
  }

  clearSight(a:Point,b:Player){
    return !this.walls.some(box=>(b.crouching||!lowCover(box))&&blocked(a,b,box,0))
  }
  clear(a: Point, b: Point, pad = 0) {
    return !this.walls.some(box => blocked(a, b, box, pad))
  }

  nearest(p: Point) {
    const index = Math.round((p.z + 31) * 2) * WIDTH + Math.round((p.x - westEdge) * 2)
    if (this.open[index]) return index
    let best = -1, gap = Infinity
    for (let i = 0; i < SIZE; i++) {
      if (!this.open[i]) continue
      const q = point(i), d = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
      if (d < gap) { gap = d; best = i }
    }
    return best
  }

  // Flood the same walkable grid both for pursuit and for tentative closures.
  flood(origin: Point, closure?: Point) {
    this.prev.fill(-1)
    const start = this.nearest(origin)
    if (start < 0) return 0
    this.prev[start] = start
    this.queue[0] = start
    let n = 1
    for (let j = 0; j < n; j++) {
      const i = this.queue[j]
      for (let direction = 0; direction < 4; direction++) {
        const k = i + (direction === 0 ? -1 : direction === 1 ? 1 : direction === 2 ? -WIDTH : WIDTH)
        if (!this.open[k] || this.prev[k] >= 0) continue
        if (closure && dist(point(k), closure) < RADIUS + .32) continue
        this.prev[k] = i
        this.queue[n++] = k
      }
    }
    return n
  }

  canReach(target: Point) {
    for (let i = 0; i < SIZE; i++) {
      if (this.prev[i] >= 0 && dist(point(i), target) <= 1.5) return true
    }
    return false
  }

  // Reuse the hunter's grid. Stop at a reachable face of the prop rather
  // than trying to walk a straight line to its non-walkable centre.
  bearing(from:Point, destination:Box, closure?:Point){
    const count=this.flood(from,closure)
    let goal=-1
    for(let j=0;j<count;j++){
      const i=this.queue[j]
      if(this.prev[i]<0)break
      const p=point(i)
      const gap=Math.hypot(Math.max(0,Math.abs(p.x-destination.x)-destination.w/2),
        Math.max(0,Math.abs(p.z-destination.z)-destination.d/2))
      if(gap<=.95){goal=i;break}
    }
    if(goal<0)return destination
    const visible=(p:Point)=>{
      if(!this.clear(from,p,.33))return false
      if(!closure)return true
      const dx=p.x-from.x,dz=p.z-from.z
      const t=Math.max(0,Math.min(1,((closure.x-from.x)*dx+(closure.z-from.z)*dz)/(dx*dx+dz*dz||1)))
      return Math.hypot(closure.x-from.x-dx*t,closure.z-from.z-dz*t)>RADIUS+.15
    }
    while(this.prev[goal]!==goal&&!visible(point(goal)))goal=this.prev[goal]
    return dist(from,point(goal))<.2?destination:point(goal)
  }

  next(a: Point, b: Point) {
    if (this.clear(a, b, .29)) return b
    this.flood(a)
    let i = this.nearest(b)
    if (i < 0 || this.prev[i] < 0) return a
    while (this.prev[i] !== i && !this.clear(a, point(i), .29)) i = this.prev[i]
    return point(i)
  }
}

export const manorPatrol = [
  [{ x: -8, z: -7 }, { x: 5, z: -7 }, { x: 8, z: 6 }, { x: -8, z: 5 }],
  [{ x: 16, z: 0 }, { x: 30, z: 0 }, { x: 29, z: -7 }, { x: 18, z: 7 }],
  [{ x: 39, z: 0 }, { x: 44, z: 6 }, { x: 55, z: 6 }, { x: 54, z: -6 }],
]
export const factoryPatrol = [
  [{x:-14,z:-9}, {x:9,z:-11}, {x:16,z:3}, {x:0,z:9}, {x:-10,z:6}],
  [{x:25,z:0}, {x:32,z:-10}, {x:40,z:-7}, {x:40,z:6}, {x:26,z:9}],
  [{x:63,z:3}, {x:73,z:11}, {x:87,z:12}, {x:93,z:0}, {x:83,z:-9}],
]

export const ghostStarts={
  factory:[[-15,-8],[51,-1],[80,10],[80,-10]],
  manor:[[-9,0],[32,-1],[48,6],[48,-6]]
}
export class Hunt {
  awake=false
  thought=''
  private thoughtTime=0
  private met=false
  private round=0
  private wait=10+Math.random()*20
  private tempo=1
  get countTempo(){return this.tempo}
  countVoice=1
  // Ultra-fast 三, 二, 一木头人. The last two share one uninterrupted recording.
  private readonly ultra=[.45,.29,.192]
  get tailing(){return this.wide&&this.entered===1&&this.round>=120}
  private pursuitStep=0
  private nextStep?:Point
  private shuffle=0
  private occupied:Point[]=[]
  private speaker=0
  private speak(text:string,sister=1){
    this.speaker=sister
    this.thought=text;this.thoughtTime=3
  }
  private get route(){return this.wide?this.patrol.slice(Math.max(0,this.stage-1),this.stage+1).flat():this.patrol[this.stage]}
  get beats(){
    if(this.count<=0)return 0
    if(this.countVoice===3)return this.count>1.6+this.ultra[2]+this.ultra[1]?1:this.count>1.6+this.ultra[2]?2:3
    return this.count>3.2?1:this.count>2.4?2:3
  }
  // The rack at x=30 masks a window at z=-2. Its inner edge is z=-1.4.
  girls:Girl[]
  warning = ''
  freeze = false
  reaching=false
  reach=0
  giftTime=-1
  giftWait=0
  giftBell=false
  humDuration=10.71
  private floor = new Floor()
  private stage = -1
  private entered = 0
  private safe = 0
  private lastMask = 0
  private lastPos: Point | undefined
  private target: Point = { x: 0, z: -7 }
  private waypoint: Point | undefined
  private pathWait = 0
  private patrolIndex = 0
  private previousDoor?:Box
  private crossing:Point[]=[]
  private huntTime = 0
  private firstBell = 0
  private search = 0
  private saw = false
  private caughtHiding = 0
  private hidden = false
  private ear = 0
  private count = 0
  private cooldown = 0
  private moved = 0
  private demo = true
  private release = 0
  private smoke = 0
  private chimneyWait = 0
  private side = -1

  private boxes: Box[]
  private wide: boolean
  private patrol: Point[][]
  private quiet = 0
  private readonly disabled: Set<number>
  constructor(boxes: Box[],disabled=new Set<number>(),opening=true) {
    this.met=!opening
    this.disabled = disabled
    this.boxes = boxes
    this.wide = factoryMap(boxes)
    this.patrol = this.wide ? factoryPatrol : manorPatrol
    this.girls=ghostStarts[this.wide?'factory':'manor'].slice(0,3).map(([x,z])=>girl(x,z))
  }

  // A live change must release only this sister's trap, not reset the room.
  setDisabled(index:number,off:boolean){
    const g=this.girls[index]
    if(!g||this.disabled.has(index)===off)return
    if(!off){
      this.disabled.delete(index)
      if(index===2)this.chimneyWait=0
      return
    }
    this.disabled.add(index)
    g.visible=false;g.action='idle';g.latch=undefined;g.opening=0
    if(index===0){
      this.saw=false
      this.caughtHiding=this.search=this.huntTime=this.ear=this.quiet=this.firstBell=0
      this.waypoint=this.previousDoor=undefined
      this.crossing=[]
      if(this.stage>=0)this.target=this.patrol[this.stage][0]
      if(!this.beats&&!this.girls[2].visible)this.warning=''
    }else if(index===1){
      if(this.beats||this.freeze)this.warning=''
      this.count=this.moved=this.release=this.reach=this.round=this.pursuitStep=0
      this.freeze=this.reaching=false
      this.nextStep=undefined
      this.wait=10+Math.random()*20
    }else{
      this.cancelSmoke()
      this.shuffle=0;this.occupied=[]
    }
    if(this.speaker===index){this.thought='';this.thoughtTime=0}
  }

  private cancelSmoke() {
    this.giftWait=0
    this.giftTime=-1
    this.smoke = 0
    this.girls[2].visible = false
    this.girls[2].action = 'idle'
    this.chimneyWait = this.wide ? 34 : 18
  }

  private resetThreats() {
    this.girls[0].action = this.girls[1].action = 'idle'
    this.saw = this.freeze = this.reaching = false
    this.reach=0
    this.count = this.caughtHiding = this.release = this.search = 0
    this.quiet = 0
    this.waypoint = undefined
    this.cancelSmoke()
  }

  doorNoise(p:Box){
    if(p.kind==='opened')this.awake=true
    this.crossing=[]
    // Door collision is resolved while walking.
    this.previousDoor=undefined
    this.waypoint=undefined
    if(this.girls[0].action==='walk'&&dist(this.girls[0],p)<17)this.target=p.kind==='door'?copy(this.girls[0]):p.d>p.w?{x:p.x-2.1,z:p.z}:{x:p.x,z:p.z+Math.sign(p.z)*2.1}
  }
  openDoor?:(door:Box)=>boolean
  private canSee(a:Point,p:Player){
    return this.floor.clearSight(a,p)&&!this.boxes.some(b=>b.kind==='door'&&blocked(a,p,b,0))
  }
  private atDoor(g:Girl,to:Point){
    if(g.latch)return true
    const b=this.boxes.find(b=>b.kind==='door'&&dist(b,g)<1.6&&blocked(g,to,b,.31))
    if(!b)return false
    g.latch=b;g.opening=.001;face(g,b)
    return true
  }
  private walk(to: Point, speed: number, dt: number) {
    const g = this.girls[0]
    this.pathWait -= dt
    if (!this.waypoint || this.pathWait <= 0 || dist(g, this.waypoint) < .04) {
      this.waypoint = this.floor.next(g, to)
      this.pathWait = .25
    }
    const n = this.waypoint, gap = dist(g, n)
    if (gap <= .001) return false
    if(this.atDoor(g,n))return true
    face(g, n)
    const step = Math.min(1, dt * speed / gap)
    g.x += (n.x - g.x) * step
    g.z += (n.z - g.z) * step
    return true
  }

  private pursue(dt: number, p: Player, press: boolean) {
    const g = this.girls[0], d = dist(g, p)
    const alert = g.action === 'warn' || g.action === 'chase'
    const front = (p.x - g.x) * Math.sin(g.yaw) + (p.z - g.z) * Math.cos(g.yaw)
    const sees = !p.hidden && this.quiet <= 0 && d <= (this.wide ? alert?radii.track:radii.sight*(p.crouching?.7:1) : 16) &&
      (alert || d < 1.6 || front >= .707 * d) && this.canSee(g,p)
    if (p.hidden && !this.hidden && alert && this.saw && this.canSee(g,p)) {
      this.caughtHiding = 1.5
    }
    this.saw = sees
    if (!p.hidden) this.caughtHiding = 0
    if (this.caughtHiding > 0) {
      this.caughtHiding -= dt
      this.warning = '她看见你进柜了！立刻离开'
      if (this.caughtHiding <= 0) return cause.locker
      return ''
    }
    if (sees) {
      this.crossing=[]
      this.target = copy(p)
      this.search = 0
      if (!alert) {
        if (!this.wide&&this.smoke > 0) this.cancelSmoke()
        g.action = 'warn'
        this.huntTime = 1.2
        this.waypoint = undefined
      }
    }
    if (g.action === 'warn') {
      face(g, this.target)
      this.warning = '双铃 · Jane发现你了！绕过拐角再躲'
      this.huntTime -= dt
      if (this.huntTime <= 0) g.action = 'chase'
      return ''
    }
    if (g.action === 'chase') {
      this.warning = sees ? '快跑！切断视线再进柜' : '她追丢了 · 藏好'
      const moving = this.walk(this.target, chaseSpeed, dt)
      if (!p.hidden && sees && dist(g, p) <= (this.wide?radii.grab:.85) && this.canSee(g,p)) {
        return cause.chase
      }
      if (!sees && (!moving || dist(g, this.target) < .55)) {
        g.action = 'idle'
        this.search = this.wide ? 2.5 : 5
        if (this.wide) this.quiet = 11
        this.waypoint = undefined
      }
      return ''
    }
    this.ear -= dt
    if (this.search > 0) {
      this.search -= dt
      g.yaw += dt * 1.25
      if (this.search <= 0) {
        const route = this.route
        this.target = route.reduce((a, b) => dist(a, g) > dist(b, g) ? a : b)
      }
      return ''
    }
    const hearing = this.wide ? radii.hear*(p.running?1:p.crouching?.125:.5) : (p.running ? 10 : 4)
    if (this.quiet <= 0 && !p.hidden && ((press && d < 14) || (this.ear <= 0 && p.moving && d < hearing))) {
      this.crossing=[]
      this.target = copy(p)
      this.ear = 1.8
      this.waypoint = undefined
    }
    g.action = 'walk'
    if (dist(g, this.target) < .6 || !this.walk(this.target, this.wide ? 1.7 : 1.95, dt)) {
      const route = this.route
      if(this.crossing.length){
        this.target=this.crossing.shift()!
        this.waypoint=undefined
        return ''
      }
      const options=route.filter((v,i)=>i!==this.patrolIndex&&dist(g,v)>3)
      const doors=this.boxes.filter(b=>(b.kind==='opened'||b.kind==='door')&&(!this.wide||b.x<20+40*this.stage&&(this.stage<2||b.x>=20))&&b!==this.previousDoor&&dist(g,b)<30&&dist(g,b)>3)
      if(doors.length&&Math.random()<.47){
        const door=doors[Math.floor(Math.random()*doors.length)]
        this.target={x:door.x,z:door.z+Math.sign(door.z)*2}
        if(this.wide){
          const entry=portals.find(([x,z])=>x===door.x&&z===door.z)
          if(entry){
            const [first,...rest]=entry[3]
            this.target=copy(suites[first])
            this.crossing.push(...rest.map(i=>copy(suites[i])))
            const exit=portals.find(o=>o!==entry&&o[3][0]===entry[3].at(-1))
            if(exit&&this.boxes.some(b=>b.x===exit[0]&&b.z===exit[1]&&b.kind==='opened'))
              this.crossing.push(exit[0]===-20?{x:exit[0]+1.1,z:exit[1]}:{x:exit[0],z:exit[1]-Math.sign(exit[1])*1.1})
          }
        }
        const room=wings(!this.wide).find(r=>r.z===door.z&&(r.a===door.x||r.b===door.x))
        if(room){
          const other=room.a===door.x?room.b:room.a
          const exit=doors.find(b=>b.z===room.z&&b.x===other)
          // Investigate the blind side even with only one door open. If both
          // are open, leave through the other and resume the hall patrol.
          this.crossing.push({x:room.x,z:room.z+room.s*room.d*.69})
          if(exit)this.crossing.push({x:exit.x,z:exit.z+room.s*1.6},{x:exit.x,z:exit.z-room.s*1.2})
        }
        this.previousDoor=door
      }else{
        this.previousDoor=undefined
        this.target=options[Math.floor(Math.random()*options.length)]??route[0]
      }
      this.patrolIndex=route.indexOf(this.target)
      this.waypoint = undefined
    }
    return ''
  }

  private onStripe(p: Player) {
    if(this.wide)return !p.hidden&&dist(this.girls[1],p)<=radii.stripe
    return !p.hidden && p.x >= 12 && Math.abs(p.z) <= 2.3 && this.floor.clear(this.girls[1], p)
  }

  private inspect(dt: number, p: Player, travel: number) {
    const g = this.girls[1]
    this.count -= dt*(this.count>1.6?this.tempo:1)
    if (this.count > 1.6) {
      this.reaching=false
      g.action = 'warn'
      this.warning = '青蒸 · ' + '三二一'[this.beats-1] + '  快松开移动！'
      return ''
    }
    this.reaching=false
    // Once the factory countdown starts, cover cannot cut off the final beat.
    if (!this.wide && !this.freeze && !p.hidden && !this.onStripe(p)) this.count = 0
    if (this.count > 0) {
      this.freeze = true
      this.reaching=true
      g.action = 'check'
      this.warning = '停！木头人 · 只能转头'
      if (this.count <= 1.35 && !p.hidden && p.moving) this.moved += travel
      if (this.moved > .12) {
        if (!this.demo) return cause.freeze
        this.warning = '警告 · 第三拍后要停下！'
      }
      return ''
    }
    this.count=0
    this.demo = false
    this.freeze = false
    g.action = 'idle'
    this.release = 1
    if (this.wide) this.quiet = 2
    this.warning = '通过 · 可以走了'
    return ''
  }

  private viable(p: Player, mask: number) {
    const mark = this.girls[2]
    const door = this.wide ? 60 : 36
    if (p.hidden || p.x < door || dist(p, mark) < 6 ||
        (Math.abs(p.x - mark.x) < (this.wide ? 6 : 4) && p.z * mark.z > 0)) return false
    this.floor.flood(p, mark)
    const goal = this.wide ? (mask & 32 ? 66 : 96) : (mask & 32 ? 40 : 57)
    if (!this.floor.canReach({ x: goal, z: 0 })) return false
    return this.boxes.some(b => b.kind === 'locker' && b.x > door && this.floor.canReach(b))
  }

  private block(dt: number, p: Player, mask: number) {
    const g = this.girls[2]
    if (this.smoke <= 0) {
      if (this.chimneyWait > 0 || p.hidden || p.x < (this.wide ? 60 : 36)) return ''
      const mark=ghostStarts[this.wide?'factory':'manor'][this.side===1?2:3]
      g.x=mark[0];g.z=mark[1]
      this.side *= -1
      if (!this.viable(p, mask)) { this.cancelSmoke(); return '' }
      this.smoke = 6
      g.visible = true
      g.action = 'ash'
      face(g, p)
    }
    this.smoke -= dt
    this.giftTime=6-this.smoke
    if (this.smoke <= 0 || (g.action === 'ash' && this.smoke <= 4 && !this.viable(p, mask))) {
      this.cancelSmoke()
      if (this.wide) this.quiet = 8
      return ''
    }
    if (this.smoke > 4) {
      this.warning = '老周 · 烟囱落灰，换另一条路'
    } else {
      g.action = 'block'
      this.warning = '绕行 · 别进灰圈'
      if (!p.hidden && dist(g, p) <= RADIUS) return cause.circle
    }
    return ''
  }

  private steam(dt:number,p:Player,travel:number,looking:(g:Point)=>boolean){
    const g=this.girls[1]
    this.round+=dt
    if(this.round>=180){
      this.nextStep=undefined
      this.round=0;this.wait=10+Math.random()*20
      this.speak('轮到我啦')
    }
    if(this.round<120){
      if(this.count>0){
        const caught=this.inspect(dt,p,travel)
        if(!this.count)this.wait=10+Math.random()*20
        return caught
      }
      g.action='idle'
      this.wait-=dt
      if(this.wait<=0&&this.onStripe(p)&&this.round<114.9){
        this.countVoice=Math.floor(Math.random()*3)
        this.tempo=[.7,1,1.55][this.countVoice]
        if(this.countVoice===2&&Math.random()<.5)this.countVoice=3
        if(this.countVoice===3){
          this.tempo=1
          this.moved=0;this.count=1.6+this.ultra[0]+this.ultra[1]+this.ultra[2]
          return this.inspect(0,p,0)
        }
        this.moved=0;this.count=4
        return this.inspect(dt,p,0)
      }
      return ''
    }
    if(this.round-dt<120)this.speak('轮到你喽')
    g.action='idle'
    if(p.hidden||dist(g,p)>radii.stalk||(looking(g)&&this.canSee(g,p)))return ''
    this.pursuitStep-=dt
    if(!this.nextStep||this.pursuitStep<=0||dist(g,this.nextStep)<.04){
      this.nextStep=this.floor.next(g,p);this.pursuitStep=.24
    }
    const n=this.nextStep,k=Math.min(1,dt*1.75*.75/Math.max(.001,dist(g,n)))
    if(this.atDoor(g,n))return ''
    if(this.floor.clear(g,n,.28)){
      g.x+=(n.x-g.x)*k;g.z+=(n.z-g.z)*k;g.action='walk'
    }
    return dist(g,p)<radii.touch&&this.canSee(g,p)?cause.follow:''
  }
  private gifts(dt:number,p:Player){
    const g=this.girls[2]
    const clear=(a:Point)=>!this.boxes.some(b=>(p.crouching||!lowCover(b))&&b.kind!=='parcel'&&b.kind!=='opened'&&b.kind!=='gate'&&blocked(a,p,b,0))
    this.shuffle-=dt
    if(!g.visible){
      if(this.shuffle<=0){
        const list=parcelsAt.slice()
        this.occupied=[]
        for(let i=0;i<6;i++)this.occupied.push(...list.splice(Math.floor(Math.random()*list.length),1))
        this.shuffle=16+Math.random()*17
      }
      if(p.hidden||this.chimneyWait>0)return ''
      const near=this.occupied.filter(a=>dist(a,p)<radii.alert&&clear(a)).sort((a,b)=>dist(a,p)-dist(b,p))[0]
      if(!near)return ''
      const free=parcelsAt.filter(a=>!this.occupied.includes(a))
      this.occupied.splice(this.occupied.indexOf(near),1,free[Math.floor(Math.random()*free.length)])
      Object.assign(g,near,{visible:true,action:'ash'})
      this.smoke=6
      this.giftBell=Math.random()<.5
      this.giftWait=this.giftBell?2:this.humDuration
      this.giftTime=0
      return ''
    }
    if(this.giftWait>0){
      this.giftWait=Math.max(0,this.giftWait-dt)
      if(this.giftWait)return ''
    }
    this.smoke-=dt
    if(this.smoke<=0){this.cancelSmoke();this.chimneyWait=3;return ''}
    this.giftTime=Math.min(.55+3.4*(6-this.smoke),this.smoke*3.4)
    if(!g.latch&&!p.hidden)this.atDoor(g,p)
    face(g,g.latch??p)
    g.action=this.giftTime>=1.85?'block':'ash'
    return g.action==='block'&&!p.hidden&&dist(g,p)<=radii.trap&&clear(g)?cause.gift:''
  }
  update(dt: number, p: Player, stage: number, mask: number,looking:(g:Point)=>boolean=()=>false): string {
    for(const g of this.girls){
      const b=g.latch
      if(!b)continue
      g.opening=(g.opening||0)+dt
      face(g,b)
      if(g.opening>=.28&&b.kind==='door')this.openDoor?.(b)
      if(g.opening>=.86&&b.kind==='opened'||g.opening>1.7){g.latch=undefined;g.opening=0}
    }
    if((this.thoughtTime-=dt)<=0)this.thought=''
    if(p.hidden&&!this.wide){
      this.reaching=false
      this.count=this.moved=0
      this.freeze=false
    }
    this.reach=Math.max(0,Math.min(1,this.reach+(this.reaching?9:-4.5)*dt))
    const [hunter, inspector] = this.girls
    const door = (stage - .5) * (this.wide ? 40 : 24)
    const press = !!(mask & 16) && !(this.lastMask & 16)
    const travel = this.lastPos ? dist(this.lastPos, p) : 0
    this.lastPos = copy(p)
    this.lastMask = mask
    this.warning = ''
    if (this.stage !== stage) {
      // A checkpoint reload starts the patrol in the previous room, behind
      // cover. Never teleport a live pursuer when a new gate opens.
      if (this.stage === -1 && stage > 0) {
        hunter.x = door - (this.wide ? 12 : 7)
        hunter.z = this.wide ? -9 : -6
      }
      this.crossing=[]
      this.stage = stage
      this.floor.rebuild(this.boxes.filter(b=>b.kind!=='door'&&b.kind!=='opened'), stage)
      if (!hunter.visible) Object.assign(hunter, point(this.floor.nearest(hunter)))
      Object.assign(inspector, point(this.floor.nearest(inspector)))
      this.resetThreats()
      this.target = this.patrol[stage][0]
      this.patrolIndex = 0
      this.safe = stage&&!this.wide ? 2 : 0
      this.chimneyWait = 0
      this.demo = !this.wide&&stage < 2
    }
    inspector.visible = !this.disabled.has(1)&&(this.wide?stage===1||stage===2&&this.entered===1&&p.x<door:stage>=1)
    if (inspector.visible) face(inspector, p)
    if (!(mask & 1)&&!(this.wide&&this.awake)) return ''
    if (!this.disabled.has(0)&&!hunter.visible) {
      hunter.visible = true
      if (!stage&&!this.wide) {
        face(hunter, p)
        this.target = copy(p)
        this.firstBell = 1.8
      }
    }
    if (this.entered < stage && p.x >= door) {
      this.entered = stage
      this.resetThreats()
      this.safe = this.wide ? 0 : 6
      this.chimneyWait = 0
    }
    if (this.safe > 0) {
      this.safe -= dt
      if (this.entered !== stage || p.x <= door + (this.wide ? 8 : 4)) return ''
      this.safe = 0
    }
    this.cooldown -= dt
    this.chimneyWait -= dt
    this.quiet -= dt
    if(this.wide){
      if(stage===0&&hunter.visible&&!this.met&&!p.hidden&&dist(hunter,p)<=20&&this.canSee(hunter,p)&&looking(hunter)){
        this.met=true;this.speak('老天爷，那是什么东西...',0)
      }
      if(inspector.visible&&this.entered===1){
        const caught=this.steam(dt,p,travel,looking)
        if(caught||this.count>0||this.freeze)return caught
      }
      if(stage===2&&this.entered===2&&!this.disabled.has(2)){
        const caught=this.gifts(dt,p)
        if(caught)return caught
      }
      const result=hunter.visible?this.pursue(dt,p,press):''
      this.hidden=p.hidden
      return result
    }
    if (this.count > 0) return this.inspect(dt, p, travel)
    if (this.release > 0) {
      this.release -= dt
      this.warning = '通过 · 可以走了'
      return ''
    }
    const death = hunter.visible?this.pursue(dt, p, press):''
    this.hidden = p.hidden
    if (death || hunter.action === 'warn' || hunter.action === 'chase' || this.caughtHiding > 0) return death
    if (!stage && this.firstBell > 0) {
      this.firstBell -= dt
      this.warning = '铃声响起 · Jane开始巡逻'
    }
    if (this.quiet > 0) return ''
    if (inspector.visible && this.cooldown <= 0 && this.smoke <= 0 && this.onStripe(p)) {
      this.count = 4
      this.moved = 0
      this.cooldown = this.wide ? 38 : 22
      return this.inspect(dt, p, 0)
    }
    return stage === 2 && !this.disabled.has(2) ? this.block(dt, p, mask) : ''
  }
}

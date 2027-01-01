import type {Input,Loot,Player,State} from './lan-rules'
import {sabotage,cutSeconds,printSeconds,step,wireSeconds} from './lan-powers'
import {thresholds,exits,lockers,lockerFront,hall,clear,cutters,free,gap,inSight,lever,presses,shrines,sleds,tree,type Point} from './lan-map'
import {distance,type Box} from './factory'
import {westEdge} from './plant'

// Only the host owns these paths. No route or perception state goes into snapshots.
type Task='roam'|'fetch'|'deliver'|'rescue'|'heal'|'work'|'board'|'pray'|'exit'|'flee'|'hunt'
type Goal={task:Task,at:Point,box?:Box}
const width=(100-westEdge)*2+1, size=width*125
const cell=(x:number,z:number)=>Math.round((x-westEdge)*2)+width*Math.round((z+31)*2)
const xOf=(i:number)=>westEdge+i%width*.5
const zOf=(i:number)=>Math.floor(i/width)*.5-31
const offsets=[1,-1,width,-width]
const sector=(p:Point)=>Math.floor((p.x-westEdge)/10)*8+Math.floor((p.z+31)/8)
const grids=new WeakMap<State,WalkGrid>()
const brains=new WeakMap<Player,Brain>()

function reached(p:Point,g:Goal,margin=0){
  if(g.task==='flee')return false
  if(g.task==='hunt')return gap(p,g.at)<.65&&clear(p,g.at)
  if(g.task==='roam')return gap(p,g.at)<.23
  const d=g.box?distance(p.x,p.z,g.box):gap(p,g.at)
  return d<(g.task==='rescue'||g.task==='heal'?1.65:1.3)-margin&&clear(p,g.at,g.box)
}
class WalkGrid{
  visited=new Float32Array(Math.ceil(width/20)*8)
  open=new Uint8Array(size)
  prev=new Int32Array(size)
  queue=new Int32Array(size)
  exits=new Int32Array(8)
  values=new Float32Array(8)
  escapeOrder=offsets.slice()
  revision=-1
  private blocked=new Uint8Array(thresholds.length)
  private launched=false
  private refresh(b:Box){
    const x0=Math.floor((b.x-b.w/2-1)*2),x1=Math.ceil((b.x+b.w/2+1)*2)
    const z0=Math.floor((b.z-b.d/2-1)*2),z1=Math.ceil((b.z+b.d/2+1)*2)
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      if(x>=westEdge*2&&x<=200)this.open[cell(x/2,z/2)]=+free(x/2,z/2,false,this.launched,.33)
    }
  }
  sync(s:State){
    let revision=+s.launched
    for(const door of s.doors)revision=revision*2+Number(door>0&&door<4)
    if(this.revision===revision)return
    const first=this.revision<0,changeSled=this.launched!==s.launched
    this.revision=revision;this.launched=s.launched
    if(first)for(let i=0;i<size;i++)this.open[i]=+free(xOf(i),zOf(i),false,s.launched,.33)
    else if(changeSled)for(const b of sleds)this.refresh(b)
    for(let i=0;i<s.doors.length;i++){
      const v=+(s.doors[i]>0&&s.doors[i]<4)
      if(!first&&v!==this.blocked[i])this.refresh(thresholds[i])
      this.blocked[i]=v
    }
  }
  // Breadth-first search to a reachable interaction position, never the centre
  // of a solid machine. Reuse the same scratch storage across all survivors.
  route(s:State,p:Player,g:Goal,path:number[],avoid:boolean){
    const {open,prev,queue}=this
    prev.fill(-1)
    if(avoid)for(const a of s.players){
      if(a===p||a.locker>=0||a.ride||a.life==='dead'||a.life==='aboard')continue
      const i=cell(a.x,a.z)
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)prev[i+j*width+k]=-2
    }
    let start=-1,best=Infinity
    const origin=cell(p.x,p.z)
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const i=origin+j*width+k
      const d=(xOf(i)-p.x)**2+(zOf(i)-p.z)**2
      if(open[i]&&d<best&&prev[i]===-1){start=i;best=d}
    }
    if(start<0)return false
    let n=1,end=-1,score=-Infinity,depth=0,nextLayer=1
    const flee=g.task==='flee'
    const clearance=flee?Math.min(1.8,gap(p,g.at)):0
    const directions=flee?this.escapeOrder:offsets
    if(flee){
      this.values.fill(-Infinity)
      // For equal-length paths, put the steps away from the threat first.
      const dx=p.x-g.at.x,dz=p.z-g.at.z
      const x=dx<0?-1:1,z=dz<0?-width:width
      directions[0]=Math.abs(dx)>Math.abs(dz)?x:z
      directions[1]=directions[0]===x?z:x
      directions[2]=-directions[1];directions[3]=-directions[0]
    }
    queue[0]=prev[start]=start
    const q={x:0,z:0}
    for(let j=0;j<n;j++){
      const i=queue[j]
      q.x=xOf(i);q.z=zOf(i)
      if(flee){
        // Search up to 13 m of walkable path. Prefer distance and corners
        // that break sight, but don't take a shortcut through the hunter.
        if(j===nextLayer){depth++;nextLayer=n}
        const d=gap(q,g.at)
        if(i!==start&&d<clearance)continue
        if(depth>=2){
          // Keep one candidate per direction. Only these need a sight test.
          const dx=q.x-p.x,dz=q.z-p.z,ax=Math.abs(dx),az=Math.abs(dz)
          const dir=ax<az*.414?(dz<0?0:1):az<ax*.414?(dx<0?2:3):4+(dx<0?2:0)+(dz<0?1:0)
          const value=d+.25*Math.hypot(dx,dz)
          if(value>this.values[dir]){this.values[dir]=value;this.exits[dir]=i}
        }
        if(depth>=26)continue
      }else if(Math.abs(q.x-g.at.x)<4&&Math.abs(q.z-g.at.z)<4&&reached(q,g,.16)){
        end=i;break
      }
      for(const delta of directions){
        const k=i+delta
        if(open[k]&&prev[k]===-1){prev[k]=i;queue[n++]=k}
      }
    }
    if(flee){
      const eye={...g.at,yaw:0}
      const target={x:0,z:0,crouch:false}
      for(let j=0;j<this.values.length;j++){
        if(this.values[j]+2<=score)continue
        const i=this.exits[j]
        target.x=xOf(i);target.z=zOf(i)
        eye.yaw=Math.atan2(target.x-eye.x,eye.z-target.z)
        const safe=this.values[j]+(inSight(eye,target,s.launched)?0:2)
        if(safe>score){score=safe;end=i}
      }
    }
    if(end<0)return false
    for(let k=end;k!==start;k=prev[k])path.push(k)
    if(best>.04||!path.length)path.push(start)
    return true
  }
}

function visible(p:Player,b:Point,ignore?:Box){
  const d=gap(p,b)
  return d<=15&&(b.x-p.x)*Math.sin(p.yaw)-(b.z-p.z)*Math.cos(p.yaw)>=.45*d&&clear(p,b,ignore)
}
function claimed(team:Player[],p:Player,at:Point){
  return team.some(a=>a!==p&&a.life==='free'&&brains.get(a)?.goal?.at===at)
}
function pick(s:State,p:Player,team:Player[],brain:Brain):Goal|undefined{
  const goal=brain.goal
  const possible=(a:Point)=>brain.blocked!==a||s.time>=brain.retry
  // Bagged teammates are the one distress signal visible across the map.
  if(!p.penance){
    const bag=team.find(a=>a.life==='bag'&&possible(a)&&!claimed(team,p,a))
    if(bag)return {task:'rescue',at:bag}
  }
  const powered=s.wire>=wireSeconds||s.tree>=40
  const printed=s.print.filter(v=>v>=printSeconds).length
  const cut=s.cut.filter(v=>v>=cutSeconds).length
  if(s.launched&&cut>=team.length&&printed>=team.length&&!p.grace&&!p.penance){
    const seat=sleds.filter(possible).sort((a,b)=>gap(a,p)-gap(b,p))[0]
    if(seat)return {task:'board',at:seat,box:seat}
  }
  if(p.penance){
    const altar=shrines.find(a=>possible(a)&&(goal?.at===a||visible(p,a)))
    if(altar)return {task:'pray',at:altar}
    return
  }
  if(s.escape&&!p.grace&&team.length===1){
    const exit=exits[s.exit]
    if((p.has&256||s.escape===2)&&exit&&possible(exit))return {task:'exit',at:exit}
    if(!(p.has&256)&&s.escape===1){
      let key:Loot|undefined
      for(const a of s.loot)if(a.kind===8&&!a.taken&&possible(a)&&(!key||gap(a,p)<gap(key,p)))key=a
      if(key)return {task:'fetch',at:key}
    }
  }
  if(p.has&3&&possible(tree))return {task:'deliver',at:tree,box:tree}
  if(p.has&16&&possible(lever))return {task:'deliver',at:lever,box:lever}
  if(p.med&&!p.grace){
    const ally=team.find(a=>a!==p&&!a.wrap&&!a.execution&&!a.ride&&a.locker<0&&!a.grace&&
      (a.life==='down'||a.life==='free'&&a.hp<2)&&possible(a)&&!claimed(team,p,a)&&
      !team.some(m=>m.heal&&m.patient===a.id)&&(goal?.at===a&&gap(p,a)<15&&clear(p,a)||visible(p,a)))
    if(ally)return {task:'heal',at:ally}
  }
  // Fixed stations are known. Only loose parts need to be seen first.
  if(goal?.task==='work'&&p.working&&p.progress<1&&
    (goal.at!==tree&&goal.at!==lever||!powered))return goal
  const station=(list:Box[],label:string,slots:number)=>{
    let nearest:Box|undefined
    for(const b of list){
      if(team.some(a=>a!==p&&a.life==='free'&&(a.action===label&&a.job>=0&&distance(a.x,a.z,b)<1.45||
        brains.get(a)?.goal?.at===b))){slots--;continue}
      if(possible(b)&&(!nearest||gap(p,b)<gap(p,nearest)))nearest=b
    }
    if(slots>0&&nearest)return {task:'work' as const,at:nearest,box:nearest}
  }
  if(cut<Math.min(printed,team.length)){
    const goal=station(cutters,'剪票根',Math.min(printed,team.length)-cut)
    if(goal)return goal
  }
  if(powered&&!s.launched&&possible(lever)&&!claimed(team,p,lever))return {task:'work',at:lever,box:lever}
  if((s.installed&12)===12&&printed<team.length){
    const goal=station(presses,'打印礼签',team.length-printed)
    if(goal)return goal
  }
  if(!powered){
    if((s.installed&3)===3&&possible(tree))return {task:'work',at:tree,box:tree}
    if(s.installed&16&&possible(lever))return {task:'work',at:lever,box:lever}
  }
  let closest:Loot|undefined
  for(const item of s.loot){
    if(item.taken||item.kind>4||!possible(item)||claimed(team,p,item))continue
    if(goal?.at===item)return goal
    if(visible(p,item)&&(!closest||gap(item,p)<gap(closest,p)))closest=item
  }
  if(closest)return {task:'fetch',at:closest}
}

class Brain{
  goal?:Goal
  path:number[]=[]
  revision=-1
  scan=0
  retry=0
  blocked?:Point
  x=0;z=0;stalled=0
  tx=0;tz=0
  threat={x:0,z:0}
  look=0;glance=0;fleeUntil=0
  sense(s:State,p:Player,ghost:Player){
    if(s.time<this.look)return
    this.look=s.time+.1
    const fleeing=this.fleeUntil>s.time
    const rear=fleeing&&s.time>=this.glance
    if(rear)this.glance=s.time+.65
    const d=gap(p,ghost)
    const seen=d<=15&&ghost.still<10&&(inSight(p,ghost,s.launched)||
      (rear&&inSight({x:p.x,z:p.z,yaw:p.yaw+Math.PI},ghost,s.launched)))
    if(seen||p.hurt>.5){
      if(!fleeing)this.glance=s.time+.65
      this.threat.x=ghost.x;this.threat.z=ghost.z
      this.fleeUntil=s.time+2.5
      if(!fleeing||Math.hypot(this.tx-ghost.x,this.tz-ghost.z)>1.5)this.scan=0
    }
  }
  plan(s:State,p:Player,team:Player[],grid:WalkGrid){
    this.scan=s.time+.2
    grid.visited[sector(p)]=s.time
    const wanted:Goal|undefined=this.fleeUntil>s.time?{task:'flee',at:this.threat}:pick(s,p,team,this)
    let g=wanted??(this.goal?.task==='roam'?this.goal:undefined)
    if(g&&this.goal?.at===g.at&&g.task===this.goal.task&&this.revision===grid.revision&&
      (this.path.length||reached(p,g))&&this.stalled<.55&&Math.hypot(this.tx-g.at.x,this.tz-g.at.z)<1)return
    this.path.length=0
    this.revision=grid.revision
    this.goal=undefined
    if(!g){
      // Spread out across less visited aisles without consulting hidden objects.
      let best=Infinity
      for(let n=0;n<96;n++){
        const i=Math.floor(Math.random()*size)
        if(!grid.open[i])continue
        const at={x:xOf(i),z:zOf(i)}
        const d=gap(p,at)
        if(d<5)continue
        const score=grid.visited[sector(at)]+d*.38+Math.random()*8
        if(score<best){best=score;g={task:'roam',at}}
      }
      if(g)grid.visited[sector(g.at)]=s.time
    }
    if(!g)return
    if(!reached(p,g)&&!grid.route(s,p,g,this.path,this.stalled>=.55)){
      this.blocked=g.at;this.retry=s.time+2
    }else{
      this.goal=g;this.tx=g.at.x;this.tz=g.at.z
    }
    this.stalled=0;this.x=p.x;this.z=p.z
  }
}

export function releaseRoutes(s:State){
  grids.delete(s)
  for(const p of s.players){brains.delete(p);hunters.delete(p)}
}
export function prepareRoutes(s:State){
  let grid=grids.get(s)
  if(!grid){grid=new WalkGrid();grids.set(s,grid)}
  grid.sync(s)
  return grid
}

export function survivorInput(s:State,p:Player,team:Player[],u:Input,ghost:Player){
  let b=brains.get(p)
  if(!b){b=new Brain();brains.set(p,b)}
  u.f=u.r=0;u.run=u.tap=u.use=u.med=u.check=false;u.yaw=p.yaw
  if(p.life!=='free'||p.stuck||p.ride||p.locker>=0){b.goal=undefined;b.scan=b.fleeUntil=0;return}
  b.sense(s,p,ghost)
  if(p.hero===9&&p.eggUsed<2&&!p.eggTime&&!p.heal&&!p.penance&&!ghost.stuck&&ghost.still<10&&
    gap(p,ghost)<=6&&inSight(p,ghost,s.launched)){
    u.yaw=Math.atan2(ghost.x-p.x,p.z-ghost.z)
    u.skill=true;u.f=-1;u.run=true
    return
  }
  if(p.heal&&b.fleeUntil<=s.time)return
  if(s.time>=b.scan)b.plan(s,p,team,prepareRoutes(s))
  const g=b.goal
  if(!g){
    // A packed doorway may temporarily leave no grid route. Still break
    // the interaction and try to move away while waiting for a new path.
    if(b.fleeUntil>s.time){
      u.yaw=Math.atan2(p.x-b.threat.x,b.threat.z-p.z)
      u.f=1;u.run=true
    }
    return
  }
  if(reached(p,g)){
    b.stalled=0
    u.yaw=Math.atan2(g.at.x-p.x,p.z-g.at.z)
    switch(g.task){
      case 'roam':b.goal=undefined;b.scan=0;break
      case 'rescue':u.use=true;break
      case 'exit':u.use=s.escape===1;u.tap=s.escape===2;break
      case 'heal':u.med=true;break
      case 'work':case 'pray':
        u.tap=!p.autoUse
        u.check=p.qte>0&&1-p.qte/2>=(p.passed?p.second:p.zone)+.09
        break
      default:u.tap=true;b.scan=0
    }
    return
  }
  while(b.path.length){
    const i=b.path[b.path.length-1],dx=xOf(i)-p.x,dz=zOf(i)-p.z
    if(Math.hypot(dx,dz)<.12){b.path.pop();continue}
    u.yaw=Math.atan2(dx,-dz)
    u.f=1;u.run=g.task==='flee'||g.task==='rescue'||g.task==='deliver'||g.task==='heal'
    if(Math.hypot(p.x-b.x,p.z-b.z)>.26){b.x=p.x;b.z=p.z;b.stalled=0}
    else b.stalled+=step
    break
  }
  if(g.task==='flee'&&!b.path.length)b.scan=0
}

class Hunter {
  path:number[]=[]
  aim:Point={x:0,z:0}
  last={x:0,z:0}
  lastSeen=-1;until=0;search=-1;scan=0;giftAt=8
  stalled=0;revision=-1
  patrol=0
  nextSense=0
  target?:Player
  sense(s:State,g:Player,team:Player[]){
    let best=Infinity,target:Player|undefined
    for(const p of team){
      if(p.life!=='free'&&p.life!=='down'||p.ride)continue
      const d=gap(g,p)
      if(p.locker>=0){
        // Only investigate a locker after witnessing the disappearance.
        if(this.lastSeen===p.id&&this.until>s.time+3.65&&gap(this.last,lockers[p.locker])<2.2)
          this.search=p.locker
        continue
      }
      if(d>20)continue
      const sees=inSight(g,p,s.launched)
      const hears=d<(p.working||p.action==='祈祷'||p.action==='赎罪'?8:p.moving?(p.run?10:p.crouch?1.2:4):1.6)
      if(!sees&&!hears)continue
      const score=d+(p.life==='down'&&d>2.8?3:0)-(p.id===this.lastSeen?1.8:0)
      if(score<best){best=score;target=p}
    }
    if(target){
      this.last.x=target.x;this.last.z=target.z
      this.lastSeen=target.id;this.until=s.time+4;this.search=-1
    }
    return target
  }
  update(s:State,g:Player,team:Player[],u:Input){
    u.f=u.r=0;u.yaw=g.yaw;u.tap=u.skill=u.swing=u.use=false;u.warpKey=0
    if(g.channel||g.pack>=0||g.searchTime){this.path.length=0;this.search=-1;this.until=0;this.scan=0;return}
    if(g.warpLeft){u.warpKey=g.warp+1;return}
    if(s.time>=this.nextSense||this.target&&(!team.includes(this.target)||this.target.life!=='free'||this.target.locker>=0||this.target.ride)){
      this.target=this.sense(s,g,team)
      this.nextSense=s.time+.09
    }
    const target=this.target
    const tracking=s.time<this.until
    if(!tracking)this.search=-1
    if(target&&clear(g,target)){
      const d=gap(g,target)
      u.yaw=Math.atan2(target.x-g.x,g.z-target.z)
      if(target.life==='down'&&d<1.69){
        if(g.active&&g.hero===4)u.skill=true
        else u.tap=!g.recover
        return
      }
      if(target.life==='free'){
        if(!g.cool&&!g.active&&!g.recover&&d>3&&d<12&&(g.hero===3||g.hero===4))u.skill=true
        if(d<(g.hero===6?2.69:2.06)&&!g.recover)u.swing=true
      }
      if(d<1.08)return
      if(g.moving){u.f=1;this.scan=0;this.path.length=0;return}
    }
    if(!tracking&&!g.recover){
      if(g.hero===4&&g.active)u.skill=true
      if(g.hero===6&&!g.cool&&sabotage(s,g)>=0)u.skill=true
      if(g.hero===5&&!g.cool){
        if(g.alarm){u.warpKey=g.alarm&1?1:2;return}
        if(s.time>=this.giftAt&&s.gifts.includes(null)&&!s.gifts.some(b=>b&&gap(g,b)<8)){
          u.skill=true;this.giftAt=s.time+14
        }
      }
    }
    if(this.search>=0){
      const b=lockers[this.search],side=lockerFront[this.search]
      this.last.x=b.x;this.last.z=b.z+side*1.14
      if(gap(g,this.last)<.42){u.yaw=side>0?0:Math.PI;u.tap=true;return}
    }
    if(s.time>=this.scan||tracking&&gap(this.aim,this.last)>1.25){
      this.scan=s.time+.32
      const grid=prepareRoutes(s)
      if(!this.path.length||this.stalled>.4||this.revision!==grid.revision||tracking&&gap(this.aim,this.last)>.55){
        this.path.length=0
        this.revision=grid.revision
        const stops=s.launched?[...sleds,...cutters,...presses]:[tree,...presses,lever,...cutters]
        const patrol=stops[this.patrol++%stops.length]
        const point=tracking?{...this.last}:Math.random()<.34?hall[Math.floor(Math.random()*hall.length)]:patrol
        this.aim=point
        const goal:Goal=tracking?{task:'hunt',at:point}:{task:'work',at:point,box:point===patrol?patrol:undefined}
        if(!grid.route(s,g,goal,this.path,this.stalled>.4)&&tracking){
          // A closed doorway can cut off the last known location.
          let nearest=Infinity,door:Box|undefined
          thresholds.forEach((b,i)=>{
            if(s.doors[i]<=0||s.doors[i]>=4)return
            const cost=gap(b,g)+gap(b,point)
            if(cost<nearest){nearest=cost;door=b}
          })
          if(door)grid.route(s,g,{task:'work',at:door,box:door},this.path,false)
        }
        this.stalled=0
      }
    }
    for(let i=0;i<thresholds.length;i++){
      const b=thresholds[i]
      if(s.doors[i]>0&&s.doors[i]<4&&gap(b,g)<1.65&&clear(g,b,b)&&(!target||!clear(g,target))){
        u.yaw=Math.atan2(b.x-g.x,g.z-b.z);u.tap=true;return
      }
    }
    while(this.path.length){
      const i=this.path[this.path.length-1],dx=xOf(i)-g.x,dz=zOf(i)-g.z
      if(Math.hypot(dx,dz)<.12){this.path.pop();continue}
      u.yaw=Math.atan2(dx,-dz);u.f=1
      this.stalled=g.moving?0:this.stalled+step
      return
    }
    if(!target)u.yaw+=step*3.4
  }
}
const hunters=new WeakMap<Player,Hunter>()
export function hunterInput(s:State,p:Player,team:Player[],u:Input){
  let b=hunters.get(p)
  if(!b){b=new Hunter();hunters.set(p,b)}
  b.update(s,p,team,u)
}

export const fetchTarget=(p:Player)=>brains.get(p)?.goal?.at

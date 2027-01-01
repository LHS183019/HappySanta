import {gap,clear,free,tree,lever,presses,cutters,inVent,shrines,type Point} from './lan-map'
import {distance} from './factory'
import type {Player,State,Input} from './lan-rules'

export const step=.025
export const printSeconds=10,cutSeconds=18,wireSeconds=70
export const countdown=(value:number)=>value<=step+1e-8?0:value-step
export const powers=[
  ['筋肉之力','受击加速额外持续 2 秒。致命一击后还能行动 10 秒，随后倒地。'],
  ['吃苦耐劳','装饰、接电、压印和剪票速度提高 25%，可与维修箱叠加。'],
  ['留得青山在','开局携带急救包。倒地时按 2 消耗一包自救。'],
  ['狂热圣诞','Q · 移速与攻击恢复速度提高 50%，持续 12 秒，冷却 60 秒。'],
  ['我在看着你噢~','Q · 探头疾行 25 秒，咬中造成半刀伤害，定身 5 秒并收回。再次按 Q 收回，冷却 45 秒。'],
  ['惊喜！','单击 Q 放置或回收礼盒。6 米感应，长按 1 / 2 两秒传送，冷却 8 秒。'],
  ['破坏主义者 · 一寸长一寸强','靠近未完成的树、闸、压印机或剪票机单击 Q ，破坏 15 秒工时。冷却 30 秒，攻击距离 +30%。'],
  ['看不见我 · 嘘…','静止 10 秒隐身，解除完全隐身后 3 秒移速 +50%。警戒半径 8 米，蹲下和隐身各减半，可叠加。'],
  ['祝福 · 轻盈的身躯','移速 +15%。幸存者须在烛台祈祷，虔诚耗尽后须在 60 秒内完成赎罪。'],
  ['奶蛋炸弹','按 Q 向视野中 20 米内的追捕者投掷奶蛋。落点 2.5 米内无遮挡的追捕者会眩晕 5 秒。每局两颗。']
]
export const threatRange=16
export const warningRadius=(g:Player)=>g.hero===7?8/(g.crouch?2:1)/(g.still>=10?2:1):threatRange
export function danger(p:Player,g?:Player){
  if(!g||p.ghost||p.life!=='free'||p.ride)return 0
  return Math.max(0,1-gap(p,g)/warningRadius(g))
}
export function powerFields(){
  return {cool:0,active:0,stuck:0,grace:0,still:0,reveal:0,veil:0,faith:120,penance:0,prayed:0,
    target:-1,charge:0,channel:'',warp:-1,warpLeft:0,patient:-1,flourish:0,alarm:0,
    focusX:0,focusZ:0,homeX:0,homeZ:0,homeDuck:false,homeYaw:0}
}
export function stopReach(g:Player){
  g.x=g.homeX;g.z=g.homeZ;g.crouch=g.homeDuck;g.active=0;g.cool=45
}
export function ghostClock(s:State,g:Player,u:Input){
  g.cool=countdown(g.cool)
  if(g.active){
    g.active=countdown(g.active)
    if(g.hero===4&&(!g.active||u.skill)){stopReach(g);s.neck=[]}
    else if(!g.active)g.cool=60
  }
  if(g.hero===5){
    g.alarm=0
    s.gifts.forEach((b,i)=>{
      if(b&&s.players.some(p=>!p.ghost&&p.life==='free'&&p.locker<0&&gap(p,b)<=6))g.alarm|=1<<i
    })
  }
  if(g.stuck||g.pack>=0||g.recover||g.searchTime||g.cool||g.active||g.warpLeft||g.channel)return
  if(u.skill&&g.hero===3)g.active=12
  if(u.skill&&g.hero===4){
    g.homeX=g.x;g.homeZ=g.z;g.homeYaw=u.yaw;g.homeDuck=g.crouch;g.active=25
    s.neck=[{x:g.x,z:g.z}]
  }
  if(g.hero===5&&u.warpKey){
    const i=u.warpKey-1
    if(s.gifts[i]){g.warp=i;g.warpLeft=2}
  }
}
// Keep the bends which prevent the extending neck from cutting across walls.
export function trail(s:State,g:Player,old:Point){
  if(g.hero!==4||!g.active||!g.moving)return
  const path=s.neck
  while(path.length>1&&clear(path[path.length-2],g))path.pop()
  // A door can shut behind the head. Never append a point every tick
  // against that obstruction or grow a trail indefinitely in a tight loop.
  if(path.length<128&&!clear(path[path.length-1],g)&&gap(path[path.length-1],old)>.04)path.push(old)
}
export function shrine(p:Player){
  return shrines.findIndex(b=>gap(p,b)<1.8&&clear(p,b))
}
export function devotion(p:Player,u:Input){
  if(p.life!=='free')return false
  const near=!p.ride&&p.locker<0&&shrine(p)>=0
  const praying=near&&(!p.bot||p.penance)&&!u.f&&!u.r&&p.autoUse&&!p.moving&&!p.heal&&!p.stuck
  if(p.penance){
    if(praying){
      p.prayed=Math.min(15,p.prayed+step)
      if(p.prayed>=15-1e-8){p.prayed=p.penance=0;p.faith=45;p.flourish=.8;p.autoUse=false}
    }else{
      p.penance=countdown(p.penance)
      if(!p.penance){p.faith=120;p.prayed=0;return true}
    }
  }else if(praying)p.faith=Math.min(120,p.faith+4*step)
  else if(!(p.faith=countdown(p.faith)))p.penance=60
  return false
}

// The frog can use a dropped kit within arm's reach, until someone picks it up.
export const groundKit=(s:State,p:Player)=>p.hero===2&&p.life==='down'?
  s.loot.find(a=>!a.taken&&a.kind===5&&gap(p,a)<1&&clear(a,p)):undefined
export function patient(s:State,p:Player,selfOnly=false){
  if(p.wrap||p.execution||!p.med&&!groundKit(s,p)||p.locker>=0||p.ride||p.grace||p.stuck||p.penance)return
  if(p.life==='down')return p.hero===2?p:undefined
  if(p.life!=='free')return
  if(!selfOnly){
    let ally:Player|undefined,best=Infinity
    for(const a of s.players){
      if(a===p||a.wrap||a.execution||a.ghost||a.locker>=0||a.ride||a.grace||
        !(a.life==='down'||a.life==='free'&&a.hp<2))continue
      const d=gap(p,a)
      if(d<=2&&d<best&&(a.x-p.x)*Math.sin(p.yaw)-(a.z-p.z)*Math.cos(p.yaw)>=.45*d&&clear(p,a)){
        ally=a;best=d
      }
    }
    if(ally)return ally
  }
  return p.hp<2?p:undefined
}
export function medical(s:State,p:Player,u:Input){
  if(u.f||u.r||p.wrap){p.heal=0;p.patient=-1;return false}
  if(u.med&&!p.heal){
    const a=patient(s,p,u.run)
    if(a){p.patient=a.id;p.heal=3}
  }
  if(!p.heal)return false
  const a=s.players.find(a=>a.id===p.patient)
  if(!a||a.wrap||a.execution||p.stuck||p.penance||p.life!=='free'&&!(a===p&&p.life==='down'&&p.hero===2)||
    a.grace||a.locker>=0||a.ride||!(a.life==='free'&&a.hp<2||a.life==='down')||gap(a,p)>2||!clear(a,p)){
    p.heal=0;return false
  }
  if(!(p.heal=countdown(p.heal))){
    if(!p.med){
      const kit=groundKit(s,p)
      if(!kit)return false
      s.loot[s.loot.indexOf(kit)]={...kit,taken:true}
    }else p.med--
    a.hp=Math.min(2,a.hp+1);a.life='free';a.flourish=.86;a.wrap=0
  }
  return true
}
export function sabotage(s:State,g:Player){
  const near=(b:typeof tree)=>distance(g.x,g.z,b)<1.6&&clear(g,b,b)
  if(near(tree)&&s.tree>0&&s.tree<40)return 0
  if(near(lever)&&s.wire>0&&s.wire<wireSeconds&&!s.launched)return 1
  const i=presses.findIndex(near)
  if(i>=0&&s.print.some((v,j)=>v>0&&v<printSeconds&&s.pressAt[j]===i))return i+2
  const j=cutters.findIndex(near)
  return j>=0&&s.cut.some((v,k)=>v>0&&v<cutSeconds&&s.cutAt[k]===j)?j+4:-1
}
function damageWork(s:State,id:number){
  if(id===0)s.tree=Math.max(0,s.tree-15)
  else if(id===1)s.wire=Math.max(0,s.wire-15)
  else{
    const jobs=id>=4?s.cut:s.print,at=id>=4?s.cutAt:s.pressAt
    let left=15
    for(let i=0;i<jobs.length&&left>0;i++){
      if(at[i]!==id-(id>=4?4:2)||jobs[i]>=(id>=4?cutSeconds:printSeconds))continue
      const lost=Math.min(left,jobs[i])
      jobs[i]-=lost;left-=lost
    }
  }
}
export function channel(s:State,g:Player,u:Input){
  if(g.warpLeft){
    if(u.warpKey!==g.warp+1){g.warpLeft=0;g.warp=-1;return true}
    g.warpLeft=countdown(g.warpLeft)
    g.action='开箱传送';g.progress=1-g.warpLeft/2
    if(!g.warpLeft){
      const b=s.gifts[g.warp]!
      g.x=b.x;g.z=b.z;g.cool=8;g.flourish=.65;g.target=-2;g.warp=-1
    }
    return true
  }
  if(g.hero===4&&g.active)return true
  if(g.recover||g.searchTime||g.pack>=0)return false
  if(!g.channel){
    let id=-1,name=''
    if(g.hero===6&&!g.cool){
      id=sabotage(s,g);name='破坏设备'
    }else if(g.hero===5){
      const i=s.gifts.findIndex(b=>b&&gap(g,b)<1.45&&clear(g,b))
      if(i>=0){id=i;name='回收礼盒'}
      else if(!inVent(g)&&free(g.x,g.z,false,true,.36)){
        id=s.gifts.indexOf(null);name='放置礼盒'
      }
    }
    if(id<0)return false
    g.hint='Q '+name+(g.hero===5?' '+(id+1):'')
    if(!u.skill||u.swing||u.tap)return false
    g.target=id;g.channel=name;g.charge=0;g.moving=false
    const aim=g.hero===6?(id===0?tree:id===1?lever:id>=4?cutters[id-4]:presses[id-2]):s.gifts[id]
    if(aim)align(s,g,aim,g.hero===6?0:1.02)
    else{
      // Keep the teleport destination on walkable ground.
      const x=g.x+.88*Math.sin(g.yaw),z=g.z-.88*Math.cos(g.yaw)
      if(free(x,z,false,true,.36)&&clear(g,{x,z})){g.focusX=x;g.focusZ=z}
      else {g.focusX=g.x;g.focusZ=g.z}
    }
  }
  const duration=g.hero===6?3:1.85
  g.charge+=step;g.action=g.channel;g.progress=Math.min(1,g.charge/duration)
  if(g.charge>=duration-1e-8){
    if(g.hero===6){damageWork(s,g.target);g.cool=30}
    else s.gifts[g.target]=g.channel==='放置礼盒'?{x:g.focusX,z:g.focusZ}:null
    g.flourish=.7;g.charge=0;g.channel=''
  }
  return true
}

// The host selects a clear approach once. Clients ease their cameras to it.
export function align(s:State,g:Player,b:Point,r:number){
  g.focusX=b.x;g.focusZ=b.z
  let yaw=gap(g,b)>.05?Math.atan2(b.x-g.x,g.z-b.z):g.yaw
  if(r)for(const offset of [0,.4,-.4,.8,-.8,1.5,-1.5,Math.PI]){
    const x=b.x-r*Math.sin(yaw+offset),z=b.z+r*Math.cos(yaw+offset)
    if(free(x,z,g.crouch,s.launched)&&clear(g,{x,z})&&clear({x,z},b,b)){
      g.x=x;g.z=z;yaw+=offset;break
    }
  }
  g.yaw=yaw;g.moving=false
}

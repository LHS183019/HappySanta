import {align,step,countdown,powerFields,ghostClock,trail,stopReach,channel,devotion,medical,patient,shrine,printSeconds,cutSeconds,wireSeconds} from './lan-powers'
export {step}
export const executionTime=3.6
export const searchDuration=2.85,searchHit=1.9
import {blocked} from './hunt'
import {hunterInput,survivorInput,fetchTarget,prepareRoutes} from './lan-bots'
import {distance,type Box} from './factory'
import {lockers,lockerFront,hall,rooms,free,clear,inVent,docks,gap,presses,tree,lever,sleds,thresholds,syncDoors,cutters,
  pileStart,obstaclePools,exits,keySites,supplies,ornamentSites,ticketSites,type Point} from './lan-map'

import {eggStep,stun} from './lan-egg'
const survivorIds=[0,1,2,9]
export const botSurvivor=(id:number)=>survivorIds[id%survivorIds.length]
export const hunterRole=(id:number)=>id>=3&&id<=8
export const roster=['奶格玛','牛来','奶蛙','Jane','青蒸','老周','老许','老王','老潘','奶蛋']
export const labels=['圣诞挂饰球','星灯','姓名联','住址联','大电箱','急救包','能量饮料','维修箱','备用通道钥匙']
export type Phase='lobby'|'select'|'loading'|'count'|'play'|'end'
export type Life='free'|'down'|'bag'|'dead'|'aboard'
export type Loot=Point&{kind:number,q?:number,remaining?:number,taken:boolean}
export function member(id:number,name:string,ghost:boolean){
  return {...powerFields(),eggUsed:0,eggTime:0,eggX:0,eggZ:0,eggY:0,eggToX:0,eggToZ:0,eggToY:0,id,name,ghost,hero:-1,locked:false,ready:false,x:0,z:0,yaw:0,hp:2,
    life:'free' as Life,bagged:false,ttl:0,has:0,med:0,drinks:0,sips:0,tool:0,bot:false,run:false,locker:-1,exitCD:0,found:false,search:-1,searchTime:0,pack:-1,wrap:0,execution:0,deadBag:false,bench:0,
    seat:0,mail:0,recipient:0,symbol:0,autoUse:false,second:0,perfect:0,passed:false,bonus:false,workYaw:0,feedback:0,bites:0,result:0,mutter:0,nextLine:12,working:false,untilCheck:4,qte:0,challenge:0,zone:.5,stall:0,
    crouch:false,boost:0,hurt:0,recover:0,hit:false,ride:0,from:0,heal:0,
    action:'',job:-1,progress:0,hint:'',moving:false,kills:0}
}
export type Player=ReturnType<typeof member>
export function initial(){
  return {phase:'lobby' as Phase,owner:0,time:0,players:[] as Player[],loot:[] as Loot[],
    gifts:[null,null] as (Point|null)[],neck:[] as Point[],pressAt:[] as number[],cutAt:[] as number[],doors:[] as number[],cableCD:0,exit:-1,escape:0,
    installed:0,tree:0,wire:0,print:[] as number[],cut:[] as number[],launched:false,
    reason:'',win:false}
}
export type State=ReturnType<typeof initial>
export const living=(s:State)=>s.players.filter(p=>!p.ghost&&p.life!=='dead')
export const done=(jobs:number[],seconds=printSeconds)=>jobs.filter(n=>n>=seconds).length
export const cutDone=(s:State)=>done(s.cut,cutSeconds)
export const powered=(s:State)=>s.tree>=40||s.wire>=wireSeconds
export const access=(s:State)=>s.launched&&cutDone(s)>=living(s).length&&done(s.print)>=living(s).length
export type Input={checkAt?:number,pitch?:number,aspect?:number,warpKey:number,f:number,r:number,yaw:number,run:boolean,use:boolean,tap:boolean,swing:boolean,c:boolean,med:boolean,drink:boolean,skill:boolean,hold:boolean,check:boolean}
export const idle=(yaw=0):Input=>({warpKey:0,f:0,r:0,yaw,run:false,use:false,tap:false,swing:false,c:false,med:false,drink:false,skill:false,hold:false,check:false})

const shuffle=<T>(a:T[])=>{
  const copy=a.slice()
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}
function drop(s:State,p:Player){
  const kinds=[0,1,4,8].filter(k=>p.has&(1<<k))
  for(let n=0;n<p.med;n++)kinds.push(5)
  for(let n=0;n<p.drinks;n++)kinds.push(6)
  if(p.tool)kinds.push(7)
  for(const kind of kinds){
    let at={x:p.x,z:p.z}
    for(let i=0;i<12;i++){
      const a=p.yaw+kind*2.4+i*.53,x=p.x+.62*Math.cos(a),z=p.z+.62*Math.sin(a)
      if(free(x,z,true,s.launched,.38)&&clear(p,{x,z})&&!s.loot.some(b=>!b.taken&&gap(b,{x,z})<.57)){
        at={x,z};break
      }
    }
    const item={...at,kind,taken:false,...(kind===7?{remaining:p.tool}:{})}
    const slot=s.loot.findIndex(v=>v.taken&&v.kind===kind)
    if(slot<0)s.loot.push(item)
    else s.loot[slot]=item
  }
  p.has=p.med=p.drinks=p.tool=0
}
export function finish(s:State,win:boolean,reason:string){
  s.phase='end';s.win=win;s.reason=reason
}
export function remove(s:State,p:Player){
  drop(s,p)
  s.players=s.players.filter(other=>other!==p)
  if(s.owner===p.id)s.owner=s.players.find(a=>!a.bot)?.id||0
  if(s.phase==='lobby'||s.phase==='select'){
    if(p.ghost&&s.players.length)Object.assign(s.players[0],{ghost:true,hero:-1,locked:false})
  }else if(s.phase!=='end'){
    if(p.ghost)finish(s,true,'追猎者离开了工厂')
    else if(!living(s).length)finish(s,false,'没有幸存者留在工厂')
  }
}
export function prepare(s:State){
  function facing(p:Point){
    let best=0,max=-1
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8
      let score=0
      for(const offset of [-.42,0,.42])for(let d=.5;d<=7;d+=.5){
        if(!free(p.x+Math.sin(angle+offset)*d,p.z-Math.cos(angle+offset)*d,false,false,.12))break
        score+=offset?1:2
      }
      if(score>max){max=score;best=angle}
    }
    return best
  }
  s.doors=thresholds.map(()=>-1)
  for(const {main,extra} of obstaclePools){
    for(const i of shuffle(main).slice(0,3))s.doors[i]=0
    for(const i of shuffle(extra).slice(0,2))s.doors[i]=0
  }
  s.exit=Math.floor(Math.random()*exits.length);s.escape=0
  syncDoors(s.doors)
  if(s.players.some(p=>p.bot))prepareRoutes(s)
  const starts=shuffle(hall)
  const team=living(s)
  for(const p of team){
    if(p.hero===2)p.med=1
    const spawn=starts.pop()!
    Object.assign(p,spawn,{yaw:facing(spawn)})
  }
  const safe=shuffle(rooms).filter(a=>team.every(p=>gap(a,p)>=18))
  const far=(a:Point)=>Math.min(...team.map(p=>gap(a,p)))
  const origin=safe[0]??rooms.slice().sort((a,b)=>far(b)-far(a))[0]
  Object.assign(s.players.find(p=>p.ghost)!,origin,{yaw:facing(origin)})
  const add=(v:Point,kind:number)=>s.loot.push({...v,kind,taken:false})
  shuffle(ornamentSites).slice(0,2).forEach((v,i)=>add(v,i))
  // Keep the battery in zones 2/3. Spread each pair across two zones,
  // covering all three zones without placing two items on the same spot.
  const areas=ticketSites.map(shuffle)
  const battery=shuffle(ticketSites[1].concat(ticketSites[2]))[0]
  const [both,names,addresses]=shuffle(areas.map(row=>row.filter(v=>v!==battery)))
  add(names[0],2);add(addresses[0],3);add(battery,4)
  add(both[0],2);add(both[1],3)
  const stock=shuffle([5,6,7,5,6,5,6,7,5,6])
  for(const [i,row] of shuffle(supplies).entries())for(const v of shuffle(row).slice(0,i?3:4))add(v,stock.pop()!)
  s.print=team.map(()=>0);s.cut=team.map(()=>0)
  s.phase='loading'
}
function move(s:State,p:Player,u:Input){
  p.moving=p.run=false
  if(u.f||u.r||p.stuck||p.life!=='free'||p.heal||p.locker>=0||p.ride)p.autoUse=false
  const locked=p.ghost&&!!p.stuck||p.pack>=0||!!p.channel||!!p.searchTime||!!p.wrap||!!p.execution
  if(!locked)p.yaw=u.yaw
  p.exitCD=countdown(p.exitCD)
  for(const k of ['hurt','boost','stuck','flourish'] as const)p[k]=countdown(p[k])
  p.recover=Math.max(0,p.recover-step*(p.hero===3&&p.active?1.5:1))
  if(p.recover<1e-8)p.recover=0
  if(locked)return
  if(!p.ghost&&medical(s,p,u))return
  const crawl=p.life==='down'
  if(p.warpLeft||p.stuck||(!crawl&&p.life!=='free')||p.locker>=0||p.searchTime>0)return
  if(p.ride){
    p.ride=countdown(p.ride)
    p.x=docks[1-p.from].x+(docks[p.from].x-docks[1-p.from].x)*p.ride/5
    return
  }
  if(!crawl&&u.c&&!inVent(p))p.crouch=!p.crouch
  if(!p.ghost){
    if(!crawl&&u.drink&&p.drinks){p.drinks--;p.sips++;p.boost=5}
  }
  const norm=Math.hypot(u.f,u.r)
  if(!norm)return
  p.run=!crawl&&!p.crouch&&(p.ghost?p.hero===3&&p.active>0:u.run)
  const duckSpeed=3.45*(inVent(p)?1:.54)
  const speed=crawl?duckSpeed*.8:(p.ghost?((p.crouch?3.85:5.65)*(p.hero===4&&p.active?2.5:1)):
    p.crouch?duckSpeed:u.run?5.05:3.45)
    *(p.hero===8?1.15:p.hero===3&&p.active?1.5:1)*(p.recover&&(p.hit||2-p.recover>=strikeStart-1e-8)?.3:1)
    *(p.hero===7&&(p.still>=10||p.reveal>step+1e-8&&p.veil===1)?1.5:1)*(p.boost?1.45:1)
  const dx=(Math.sin(p.yaw)*u.f+Math.cos(p.yaw)*u.r)*speed*step/norm/3
  const dz=(-Math.cos(p.yaw)*u.f+Math.sin(p.yaw)*u.r)*speed*step/norm/3
  const x=p.x,z=p.z
  const canMove=(x:number,z:number)=>{
    if(!free(x,z,crawl||p.crouch,s.launched))return false
    for(const a of s.players){
      if(a===p||a.locker>=0||a.life==='aboard'||a.life==='dead'||a.ride)continue
      const ax=a.hero===4&&a.active?a.homeX:a.x,az=a.hero===4&&a.active?a.homeZ:a.z
      const d=(x-ax)**2+(z-az)**2
      if(d<.62**2&&d<(p.x-ax)**2+(p.z-az)**2)return false
    }
    return true
  }
  for(let i=0;i<3;i++){
    if(canMove(p.x+dx,p.z))p.x+=dx
    if(canMove(p.x,p.z+dz))p.z+=dz
  }
  if(crawl&&inVent(p))p.crouch=true
  p.moving=Math.hypot(x-p.x,z-p.z)>.002
}
export const strikeStart=.45,strikeEnd=.92,hitTime=4
function strike(s:State,p:Player){
  const elapsed=2-p.recover
  if(!p.recover||p.hit||elapsed<strikeStart-1e-8||elapsed>=strikeEnd)return
  const target=living(s).filter(a=>{
    const d=gap(a,p)
    const dot=(a.x-p.x)*Math.sin(p.yaw)-(a.z-p.z)*Math.cos(p.yaw)
    return a.life==='free'&&a.locker<0&&!a.ride&&!a.grace&&d<=2.2*(p.hero===6?1.3:1)&&(!s.launched||!sleds.some(b=>blocked(p,a,b,0)))&&dot>=d*.48&&clear(p,a)
  }).sort((a,b)=>gap(a,p)-gap(b,p))[0]
  if(!target)return
  p.hit=true;p.recover+=hitTime-2
  if(p.hero===4&&p.active){
    p.recover=0;p.hit=false;p.bites++
    injure(s,target,.5)
    if(target.life==='free')target.stuck=5
    stopReach(p);s.neck=[]
  }else injure(s,target)
}
function down(s:State,p:Player){
  if(p.ride)Object.assign(p,docks[p.from])
  p.locker=-1;p.life='down';p.stuck=p.hp=p.grace=p.heal=p.boost=p.ride=p.prayed=p.penance=0
  p.faith=120;drop(s,p)
}
function injure(s:State,target:Player,amount=1){
  target.heal=0;target.hurt=.6;target.boost=target.hero===0?7:5
  if(target.hp>amount)target.hp-=amount
  else if(target.hero===0)target.grace=10
  else down(s,target)
}
function close(p:Player,b:Box){return distance(p.x,p.z,b)<1.45&&clear(p,b,b)}
function mark(p:Player,action:string,progress:number){p.action=action;p.progress=progress}
function kill(s:State,p:Player){
  p.deadBag=p.life==='bag';p.life='dead';p.ttl=p.execution=p.hurt=p.flourish=0;p.moving=p.crouch=false
  s.players.find(a=>a.ghost)!.kills++
}
type Station={p:Player,i:number,previous:number}
function processJobs(s:State,workers:Station[],jobs:number[],limit:number,verb:string){
  if(!workers.length)return
  // Reserve partial tickets for returning workers before allocating free
  // tickets to newcomers. An interrupted ticket can move between machines.
  const seconds=jobs===s.print?printSeconds:cutSeconds
  const queue=jobs.map((n,i)=>({n,i})).filter(t=>t.n<seconds).sort((a,b)=>b.n-a.n)
  let used=0
  let slots=limit-done(jobs,seconds)
  for(const {p,i,previous} of workers.sort((a,b)=>Number(b.previous>=0)-Number(a.previous>=0))){
    if(used&(1<<i)){p.hint='机器占用中';continue}
    if(slots<=0){p.hint=verb==='剪票根'&&cutDone(s)<living(s).length?'等待打印礼签':'已全部完成';continue}
    used|=1<<i;slots--
    const index=queue.findIndex(t=>t.i===previous)
    const j=queue.splice(Math.max(0,index),1)[0].i
    if(jobs===s.print)s.pressAt[j]=i;else s.cutAt[j]=i
    jobs[j]=Math.min(seconds,Math.round((jobs[j]+work(p,(jobs===s.print?presses:cutters)[i]))*1e9)/1e9)
    p.job=jobs[j]===seconds?-1:j
    mark(p,verb,jobs[j]/seconds)
  }
}
function work(p:Player,b:Point){
  p.workYaw=Math.atan2(b.x-p.x,p.z-b.z)
  p.working=true
  if(p.stall)return 0
  if(!p.qte&&(p.untilCheck=countdown(p.untilCheck))===0){p.challenge++;p.qte=2;p.passed=p.bonus=false
    p.zone=.1+Math.random()*.19;p.second=.56+Math.random()*.22
    p.perfect=(Math.random()<.5?p.zone:p.second)+.025+Math.random()*.052}
  const bonus=p.tool?.25:0
  p.tool=countdown(p.tool)
  return step*(1+bonus)*(p.hero===1?1.25:1)
}
// Validate against the current challenge and accept only a small, bounded rewind.
const rewind=.175
export function calibration(p:Player,u:Input,id:unknown,second:unknown,at:unknown){
  if(!p.qte||id!==p.challenge||second!==p.passed||u.check||
    typeof at!=='number'||!Number.isFinite(at)||at<0||at>2)return
  u.check=true
  u.checkAt=at
}
function check(s:State,p:Player,u:Input){
  p.stall=countdown(p.stall)
  if(!p.qte)return
  if(!p.autoUse||u.med||u.f||u.r||p.stuck||p.life!=='free'){p.qte=0;p.untilCheck=1;return}
  p.qte=countdown(p.qte)
  const elapsed=2-p.qte,start=p.passed?p.second:p.zone
  // A missed click can arrive just after the yellow band. The band itself
  // never widens, and an untrusted client cannot fast-forward the clock.
  const at=u.checkAt
  const pos=(at===undefined?elapsed:Math.max(elapsed-rewind,Math.min(elapsed,at)))/2
  if(!u.check&&p.qte&&elapsed<=2*(start+.15)+(p.bot?0:rewind))return
  const success=u.check&&pos>=start&&pos<=start+.15
  if(success&&pos>=p.perfect&&pos<=p.perfect+.046)p.bonus=true
  p.feedback++
  p.result=!success?-1:!p.passed?1:p.bonus?3:2
  if(success&&!p.passed){p.passed=true;return}
  if(!success)p.stall=.45
  const delta=success?p.bonus?3:0:-3
  const change=(v:number,max:number)=>Math.max(0,Math.min(max,v+delta))
  if(p.action==='装饰圣诞树')s.tree=change(s.tree,40)
  else if(p.action==='闸门接电')s.wire=change(s.wire,wireSeconds)
  else if(p.job>=0){
    const jobs=p.action==='打印礼签'?s.print:s.cut
    const seconds=jobs===s.print?printSeconds:cutSeconds
    if(jobs[p.job]<seconds)jobs[p.job]=change(jobs[p.job],seconds)
  }
  p.qte=0;p.untilCheck=4+Math.random()*3
}

function doorIndex(s:State,p:Player){
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
  let nearest=1.74,index=-1
  for(let i=0;i<s.doors.length;i++){
    const state=s.doors[i]
    if(state<0||state>=4||p.ghost&&!state||i>=pileStart&&!p.ghost&&state>0)continue
    const b=thresholds[i],dx=b.x-p.x,dz=b.z-p.z
    if(Math.abs(dx)>=nearest||Math.abs(dz)>=nearest)continue
    const d=Math.hypot(dx,dz)
    if(d<nearest&&(!p.ghost||dx*sin-dz*cos>.25*d)&&clear(p,b,b)){nearest=d;index=i}
  }
  return index
}
// Push the hunter clear of the new collider along its short axis. Prefer
// the side they came from and never land on a player or inside a wall.
function pileStrike(s:State,g:Player,b:Box){
  if(distance(g.x,g.z,b)>=.31)return
  stun(s,g,3)
  if(free(g.x,g.z,g.crouch,s.launched))return
  const vertical=b.d>b.w,normal=vertical?'x':'z',along=vertical?'z':'x'
  const offset=(vertical?b.w:b.d)/2+.33
  const side=g[normal]>=b[normal]?1:-1
  for(const sign of [side,-side])for(const shift of [0,.32,-.32,.64,-.64,.96,-.96,1.28,-1.28]){
    const a=b[normal]+sign*offset,c=g[along]+shift
    const x=vertical?a:c,z=vertical?c:a
    if(free(x,z,g.crouch,s.launched)&&clear(g,{x,z},b)&&
      !s.players.some(p=>p!==g&&p.life!=='dead'&&p.locker<0&&Math.hypot(p.x-x,p.z-z)<.62)){
      g.x=x;g.z=z;return
    }
  }
}
function doorStep(s:State,p:Player,u:Input){
  const breaking=p.channel==='破坏房门'
  const i=breaking?p.target:doorIndex(s,p)
  if(i<0||p.ride||p.locker>=0||p.stuck||p.heal||p.life!=='free'||p.pack>=0||p.recover||p.searchTime||p.warpLeft||p.active&&p.hero===4||p.channel&&!breaking)return false
  const b=thresholds[i],closed=s.doors[i]>0,pile=i>=pileStart
  if(p.ghost){
    if(!closed&&!breaking)return false
    p.hint=pile?'E 劈开杂物':'E 破门'
    if(!breaking){
      if(!u.tap)return false
      p.channel='破坏房门';p.target=i;p.charge=0;align(s,p,b,1.28)
    }
    p.charge+=step
    const f=p.charge/3
    mark(p,pile?'劈开杂物':p.channel,Math.min(1,f))
    s.doors[i]=f>=.9?4:f>=.513?3:f>=.243?2:1
    if(f>=1-1e-8){p.channel='';p.charge=0;p.target=-1}
  }else{
    const g=s.players.find(a=>a.ghost)!
    if(g.channel==='破坏房门'&&g.target===i){p.hint='正在破门';return true}
    p.hint=pile?'E 推倒杂物':closed?'E 开门':'E 关门'
    if(!u.tap)return true
    if(!closed&&s.players.some(a=>(!pile||!a.ghost)&&a.life!=='dead'&&a.locker<0&&distance(a.x,a.z,b)<.34)){p.hint=pile?'杂物下方有人，退开一步':'门口被挡住了';return true}
    s.doors[i]=closed?0:1
    p.autoUse=false
    if(pile){
      syncDoors(s.doors,true)
      pileStrike(s,g,b)
      return true
    }
  }
  syncDoors(s.doors,true)
  return true
}

// One fallback per match. Use the same three gates and living-player quota
// as the sled. Once the keys exist, finishing a job cannot revoke them.
function offerEscape(s:State,alive:Player[]){
  if(s.exit<0||s.escape||alive.length!==1||Number(s.launched)+Number(done(s.print)>0)+Number(cutDone(s)>0)>1)return
  s.escape=1
  for(const point of shuffle(keySites).slice(0,2))s.loot.push({...point,kind:8,taken:false})
}
function escapeStep(s:State,p:Player,u:Input,prev:string,progress:number){
  if(!s.escape||p.grace)return false
  const hatch=exits[s.exit]
  if(!hatch||gap(p,hatch)>1.65||!clear(p,hatch))return false
  if(s.escape===2){
    p.hint='E 从备用通道逃生'
    if(u.tap){finish(s,true,p.name+' 从备用通道离开了工厂')}
    return true
  }
  if(!(p.has&256)){p.hint='备用通道 · 需要一把钥匙';return true}
  p.hint='长按 E 开启备用通道（3 秒）'
  if(u.use&&!u.f&&!u.r&&!p.hurt){
    mark(p,'开启备用通道',(prev==='开启备用通道'?progress:0)+step/3)
    if(p.progress>=1-1e-8){
      s.escape=2;p.has&=~256;p.progress=0;p.action='';p.hint='E 从备用通道逃生'
    }
  }
  return true
}

export function selectionReady(s:State){
  return s.players.length>1&&s.players.every(p=>p.bot||p.locked)
}

export function tick(s:State,inputs:Map<number,Input>){
  if(s.phase==='select'&&selectionReady(s)){
    for(const p of s.players)if(p.bot){
      p.locked=p.ready=true
      p.hero=p.ghost?3+Math.floor(Math.random()*6):botSurvivor(p.id)
    }
    prepare(s)
  }
  if(s.phase==='loading'&&s.players.every(p=>p.ready)){s.phase='count';s.time=-3}
  if(s.phase==='count'){s.time+=step;if(s.time>=0)s.phase='play';return}
  if(s.phase!=='play')return
  s.time+=step
  syncDoors(s.doors);s.cableCD=countdown(s.cableCD)
  const printers:Station[]=[],snips:Station[]=[],decor:Player[]=[],wire:Player[]=[]
  const team=living(s),ghost=s.players.find(p=>p.ghost)!
  offerEscape(s,team)
  const use=(p:Player)=>inputs.get(p.id)??idle(p.yaw)
  for(const p of s.players){
    if(p.bot){
      if(!inputs.has(p.id))inputs.set(p.id,idle(p.yaw))
      if(p.ghost)hunterInput(s,p,team,inputs.get(p.id)!)
      else survivorInput(s,p,team,inputs.get(p.id)!,ghost)
    }
    p.hint='';p.working=false
    const u=use(p),oldX=p.x,oldZ=p.z
    if(p.ghost)ghostClock(s,p,u)
    if(u.med&&!p.ghost&&!patient(s,p,u.run))u.med=false
    if(u.tap&&!u.f&&!u.r&&!p.ghost)p.autoUse=true
    if(u.med||u.f||u.r)p.autoUse=false
    check(s,p,u)
    move(s,p,u)
    if(p.ghost){
      if(p.hero===4&&p.active)trail(s,p,{x:oldX,z:oldZ})
      if(p.hero===7&&!p.stuck){
        p.reveal=countdown(p.reveal)
        if(p.moving||u.swing||u.tap||u.use||p.pack>=0||p.searchTime||p.recover){
          if(p.still>=.25&&!p.reveal){
            p.veil=p.still/10
            p.reveal=3
          }
          p.still=0
        }else if(!p.reveal)p.still=Math.min(10,p.still+step)
      }
    }else if((p.grace&&!(p.grace=countdown(p.grace)))||(ghost.hero===8&&devotion(p,u)))down(s,p)

  }
  for(const p of s.players)if(p.hero===9)eggStep(s,p,ghost,use(p))
  // Publish a single cue so nearby clients hear the same line at the same time.
  if(s.time>=ghost.nextLine&&ghost.moving&&!ghost.crouch&&!ghost.recover&&!ghost.channel&&!ghost.searchTime&&!ghost.active&&!use(ghost).swing){
    ghost.mutter=ghost.mutter?(ghost.mutter+Math.floor(Math.random()*2))%3+1:1+Math.floor(Math.random()*3)
    ghost.nextLine=s.time+16+Math.random()*15
  }
  // Falling piles and eggs interrupt even the final tick of an attack or
  // execution. Ordinary door taps still lose to an ongoing breach.
  for(const p of team){
    const u=use(p)
    if(!p.bot&&u.tap&&p.life==='free'&&p.locker<0&&doorIndex(s,p)>=pileStart&&doorStep(s,p,u)){
      u.tap=false;p.autoUse=false
    }
  }
  const breaking=doorStep(s,ghost,use(ghost))
  // Resolve survivor door taps first, independent of seat or packet order.
  const cabinet=(p:Player)=>lockers.findIndex((b,i)=>Math.abs(b.x-p.x)<.98&&(p.z-b.z)*lockerFront[i]>.54&&distance(p.x,p.z,b)<1.14&&clear(p,b,b))
  for(const p of team){
    const u=use(p)
    if(p.bot||!u.tap||(p.locker<0&&doorIndex(s,p)>=0)||p.life!=='free'||p.stuck||p.heal||p.ride)continue
    if(p.locker>=0){
      if(!p.exitCD&&ghost.search!==p.locker){p.locker=-1;u.tap=false}
    }else if(!p.grace&&!p.penance){
      const i=cabinet(p)
      if(i>=0&&ghost.search!==i&&!team.some(a=>a.locker===i)){
        p.locker=i;p.exitCD=1.5;p.moving=false
      }
    }
  }
  if(!ghost.stuck&&!breaking&&!ghost.channel&&ghost.pack<0&&use(ghost).swing&&!ghost.recover&&!ghost.searchTime&&!ghost.warpLeft){
    ghost.recover=2;ghost.hit=false
  }
  strike(s,ghost)
  let saved:Set<number>|undefined
  for(const p of [ghost,...team]){
    const u=use(p),prev=p.action,prevProgress=p.progress,job=p.job
    if(p.ghost&&breaking){if(!p.channel){p.action='';p.progress=0}continue}
    p.action='';p.progress=0;p.job=-1
    const offer=(label:string)=>{p.hint=label;return u.tap}
    if(p.life==='aboard'){
      p.hint='已登车 · E 下车'
      if(u.tap)p.life='free'
      continue
    }
    if(p.heal){mark(p,p.life==='down'?'自救':p.patient===p.id?'治疗自己':'治疗队友',1-p.heal/3);continue}
    if(p.life!=='free'||p.stuck)continue
    if(p.ride){mark(p,'空中转运',1-p.ride/5);continue}
    if(p.locker>=0){
      p.hint=p.exitCD?'柜内 · '+p.exitCD.toFixed(1)+'s':'柜内 · E 离开'
      continue
    }
    if(!p.ghost&&!p.bot&&doorStep(s,p,u))continue
    const locker=cabinet(p)
    if(p.ghost){
      if(channel(s,p,u))continue
      if(p.searchTime){
        const before=p.searchTime
        p.searchTime=countdown(before)
        mark(p,'搜柜',1-p.searchTime/searchDuration)
        if(before>1.75&&p.searchTime<=1.75)p.found=team.some(a=>a.locker===p.search)
        if(before>searchDuration-searchHit&&p.searchTime<=searchDuration-searchHit){
          const hidden=team.find(a=>a.locker===p.search)
          if(hidden){
            hidden.locker=-1;hidden.exitCD=0;injure(s,hidden)
            const b=lockers[p.search],dir=Math.sign(p.z-b.z)
            for(const dx of [-.86,.86,0]){
              const x=b.x+dx*dir,z=b.z+dir*1.64
              if(free(x,z,false,s.launched)&&clear(p,{x,z})){hidden.x=x;hidden.z=z;break}
            }
          }
        }
        if(!p.searchTime){p.search=-1;p.found=false}
        continue
      }
      if(p.recover){mark(p,p.hit?'整理武器':'收招',1-p.recover/(p.hit?hitTime:2));continue}
      if(docks.some(a=>gap(p,a)<1.45))p.hint='吊带仅供幸存者使用'
      const victim=team.find(a=>a.life==='down'&&(p.pack>=0?a.id===p.pack:gap(p,a)<1.8&&clear(p,a)))
      if(victim){
        p.hint=victim.bagged?'E 处决':'E 装入麻袋'
        if(p.pack<0&&!u.tap)continue
        if(p.pack<0){
          align(s,p,victim,victim.bagged?1.05:1.28)
          p.pack=victim.id;victim.yaw=p.yaw+Math.PI;victim.heal=0
        }
        if(victim.bagged){
          victim.execution=Math.min(1,victim.execution+step/executionTime)
          mark(p,'处决',victim.execution)
          if(victim.execution>=1-1e-8){kill(s,victim);p.pack=-1}
          continue
        }
        const progress=(prev==='装入麻袋'?prevProgress:0)+step/5
        victim.wrap=Math.min(1,progress)
        mark(p,'装入麻袋',progress)
        if(progress>=1-1e-8){
          (saved??=new Set()).add(victim.id)
          victim.life='bag';victim.ttl=60;victim.bagged=true;victim.wrap=0;p.pack=-1
        }
      }else if(p.pack>=0)p.pack=-1
      else if(locker>=0&&offer('E 搜柜')&&u.tap){
        const b=lockers[locker],side=Math.sign(p.z-b.z)
        for(const d of [2.06,1.99,1.76,1.55,1.36,1.1,.92]){
          const z=b.z+side*d
          if(free(b.x,z,false,s.launched)&&clear(p,{x:b.x,z})){p.x=b.x;p.z=z;break}
        }
        p.moving=false;p.yaw=side>0?0:Math.PI
        p.found=false;p.search=locker;p.searchTime=searchDuration
      }
      continue
    }
    if(ghost.hero===8&&(!p.bot||p.penance)&&shrine(p)>=0){
      p.hint=p.penance?'E 赎罪':'E 祈祷'
      if(p.autoUse&&!u.f&&!u.r&&!p.moving){
        mark(p,p.penance?'赎罪':'祈祷',p.penance?p.prayed/15:p.faith/120)
        continue
      }
    }
    if(p.penance){p.hint='请前往烛台赎罪';continue}
    const bag=team.find(a=>a.life==='bag'&&gap(p,a)<1.85&&clear(p,a))
    if(bag){
      const label='营救 '+bag.name+' #'+bag.id
      if(saved?.has(bag.id)){p.hint='队友正在营救';continue}
      offer('长按 E 营救 '+bag.name+'（3 秒）')
      if(u.use&&!u.f&&!u.r){
        (saved??=new Set()).add(bag.id)
        mark(p,label,(prev===label?prevProgress:0)+step/3)
        if(p.progress>=1-1e-8){bag.life='free';bag.hp=1;bag.ttl=0}
      }
      continue
    }
    if(escapeStep(s,p,u,prev,prevProgress))continue
    if(!p.bot&&!p.grace&&locker>=0&&ghost.search!==locker&&!team.some(a=>a.locker===locker)){
      p.hint='E 躲进柜子'
      continue
    }
    const dock=docks.findIndex(a=>gap(p,a)<1.45&&clear(p,a))
    if(!p.bot&&!p.grace&&dock>=0){
      if(s.cableCD){p.hint='吊带冷却 '+Math.ceil(s.cableCD)+'s';continue}
      if(offer('E 乘吊带 · '+(dock?'退信处':'备件库'))&&u.tap){
        p.from=dock;p.ride=5;s.cableCD=20;p.crouch=false;Object.assign(p,docks[dock])
      }
      continue
    }
    let loot:Loot|undefined,nearest=1.6
    for(const item of s.loot){
      if(p.bot&&item!==fetchTarget(p))continue
      if(item.taken||item.kind===8&&(s.escape!==1||p.has&256)||item.kind===7&&p.tool||Math.abs(p.x-item.x)>=nearest||Math.abs(p.z-item.z)>=nearest)continue
      const d=gap(item,p)
      if(d<nearest&&clear(p,item)){nearest=d;loot=item}
    }
    if(loot){
      if(offer('E 拾取 '+labels[loot.kind])){
        s.loot[s.loot.indexOf(loot)]={...loot,taken:true}
        if(loot.kind===5)p.med++
        else if(loot.kind===6)p.drinks++
        else if(loot.kind===7)p.tool=loot.remaining??20
        else{
          if(loot.kind===2||loot.kind===3){
            s.installed|=1<<loot.kind
            // Replace records so the previous network snapshot stays immutable.
            for(const [i,other] of s.loot.entries())if(other.kind===loot.kind&&!other.taken)s.loot[i]={...other,taken:true}
          }
          else p.has|=1<<loot.kind
        }
      }
      continue
    }
    const workAt=(label:string)=>{p.hint='E '+label;return p.autoUse&&!u.f&&!u.r}
    const seat=s.launched?sleds.findIndex(b=>close(p,b)):-1
    if(close(p,tree)){
      if(p.has&3){
        if(offer('E 放置树饰')){s.installed|=p.has&3;p.has&=~3}
      }else if((s.installed&3)!==3)p.hint='需要挂饰球和星灯'
      else if(s.tree<40&&workAt('装饰圣诞树'))decor.push(p)
    }else if(close(p,lever)){
      if(p.bot&&p.has&16&&offer('E 安装大电箱')){p.has&=~16;s.installed|=16}
      else if(powered(s)&&!s.launched){
        if(offer('E 拉下放行闸')){
          s.launched=true
          for(const sled of sleds)for(const a of s.players)if(distance(a.x,a.z,sled)<.31)a.z=sled.z+(a.z<sled.z?-1.3:1.3)
        }
      }else if(s.launched)p.hint='已放行'
      else if(p.has&16){if(offer('E 安装大电箱')){p.has&=~16;s.installed|=16}}
      else if(!(s.installed&16))p.hint='需要大电箱或点亮圣诞树'
      else if(workAt('接电'))wire.push(p)
    }else if(seat>=0){
      if(!access(s))p.hint='请先印好礼签并剪票'
      else if(!p.grace&&offer('E 登上雪橇')&&u.tap){p.seat=seat
        p.bench=0
        while(team.some(a=>a.life==='aboard'&&a.seat===seat&&a.bench===p.bench))p.bench++
        p.life='aboard';p.moving=false}
    }else{
      const i=presses.findIndex(b=>close(p,b)),j=cutters.findIndex(b=>close(p,b))
      if(i>=0){
        if((s.installed&12)!==12)p.hint='需要姓名联和住址联'
        else if(workAt('打印礼签'))printers.push({p,i,previous:prev==='打印礼签'?job:-1})
      }else if(j>=0&&workAt('剪票根'))snips.push({p,i:j,previous:prev==='剪票根'?job:-1})
    }
  }
  for(const key of ['tree','wire'] as const){
    const workers=key==='tree'?decor:wire, max=key==='tree'?40:wireSeconds
    if(!workers.length)continue
    const contribution=workers.reduce((n,p)=>n+work(p,key==='tree'?tree:lever),0)/workers.length
    s[key]=Math.min(max,Math.round((s[key]+contribution*(1+.25*(workers.length-1)))*1e9)/1e9)
    for(const p of workers)mark(p,key==='tree'?'装饰圣诞树':'闸门接电',s[key]/max)
  }
  for(const p of team)if(p.life==='bag'&&!saved?.has(p.id)&&!(p.ttl=countdown(p.ttl)))kill(s,p)
  const alive=living(s)
  offerEscape(s,alive)
  processJobs(s,printers,s.print,alive.length,'打印礼签')
  processJobs(s,snips,s.cut,Math.min(alive.length,done(s.print)),'剪票根')
  for(const p of team)if(!p.working&&p.action!=='祈祷'&&p.action!=='赎罪')p.autoUse=false
  for(const p of team)if((!p.working||p.progress>=1)&&p.qte){p.qte=0;p.untilCheck=1}
  for(const u of inputs.values()){
    u.skill=u.tap=u.med=u.swing=u.c=u.check=u.drink=false
    u.checkAt=undefined
  }
  if(!alive.length)finish(s,false,'工厂里再也没有脚步声')
  else if(alive.every(p=>p.life==='bag'))finish(s,false,'所有幸存者都已装袋')
  else if(alive.every(p=>p.life==='aboard'))finish(s,true,alive.length+' 名幸存者乘雪橇离开了工厂')
}

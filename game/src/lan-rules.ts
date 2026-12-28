import {blocked} from './hunt'
import {distance,type Box} from './factory'
import {hall,rooms,free,clear,inVent,docks,gap,presses,tree,lever,sled,cutters,
  supplies,ornamentSites,ticketSites,type Point} from './lan-map'

export const roster=['奶格玛','牛来','奶蛙','Jane','青蒸','老周','老许','老王','老潘']
export const labels=['圣诞挂饰球','星灯','姓名联','住址联','大电箱','急救包','能量饮料','手电电池']
export type Phase='lobby'|'select'|'loading'|'count'|'play'|'end'
export type Life='free'|'down'|'bag'|'dead'|'aboard'
export type Loot=Point&{kind:number,q?:number,taken:boolean}
export function member(id:number,name:string,ghost:boolean){
  return {id,name,ghost,hero:-1,locked:false,ready:false,x:0,z:0,yaw:0,hp:2,
    life:'free' as Life,bagged:false,ttl:0,has:0,med:0,drinks:0,battery:60,light:false,
    crouch:false,boost:0,hurt:0,recover:0,hit:false,ride:0,from:0,heal:0,
    action:'',job:-1,progress:0,hint:'',moving:false,kills:0}
}
export type Player=ReturnType<typeof member>
export function initial(){
  return {phase:'lobby' as Phase,owner:0,time:0,players:[] as Player[],loot:[] as Loot[],
    installed:0,tree:0,wire:0,print:[] as number[],cut:[] as number[],launched:false,
    reason:'',win:false,events:[] as string[]}
}
export type State=ReturnType<typeof initial>
export const living=(s:State)=>s.players.filter(p=>!p.ghost&&p.life!=='dead')
export const done=(jobs:number[])=>jobs.filter(n=>n>=10).length
export const powered=(s:State)=>s.tree>=40||s.wire>=60
export const access=(s:State)=>s.launched&&done(s.cut)>=living(s).length&&done(s.print)>=living(s).length
export type Input={f:number,r:number,yaw:number,run:boolean,use:boolean,tap:boolean,swing:boolean,c:boolean,med:boolean,drink:boolean,lamp:boolean}
export const idle=(yaw=0):Input=>({f:0,r:0,yaw,run:false,use:false,tap:false,swing:false,c:false,med:false,drink:false,lamp:false})
export const step=.05
const shuffle=<T>(a:T[])=>{
  const copy=a.slice()
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}
const tell=(s:State,line:string)=>{s.events.unshift(line);s.events.length=Math.min(s.events.length,3)}
function drop(s:State,p:Player){
  for(const kind of [0,1,4])if(p.has&(1<<kind))s.loot.push({x:p.x,z:p.z,kind,taken:false})
  p.has=0
}
export function finish(s:State,win:boolean,reason:string){
  s.phase='end';s.win=win;s.reason=reason
}
export function remove(s:State,p:Player){
  drop(s,p)
  s.players=s.players.filter(other=>other!==p)
  if(s.owner===p.id)s.owner=s.players[0]?.id||0
  if(s.phase==='lobby'||s.phase==='select'){
    if(p.ghost&&s.players.length)Object.assign(s.players[0],{ghost:true,hero:-1,locked:false})
  }else if(s.phase!=='end'){
    if(p.ghost)finish(s,true,'追猎者离开了工厂')
    else if(!living(s).length)finish(s,false,'没有幸存者留在工厂')
  }
  tell(s,p.name+' 离开了房间')
}
export function prepare(s:State){
  const starts=shuffle(hall)
  const team=living(s)
  for(const p of team){
    const spawn=starts.pop()!
    Object.assign(p,spawn,{yaw:spawn.z>=0?0:Math.PI})
  }
  const safe=shuffle(rooms).filter(a=>team.every(p=>gap(a,p)>=18))
  const far=(a:Point)=>Math.min(...team.map(p=>gap(a,p)))
  const origin=safe[0]??rooms.slice().sort((a,b)=>far(b)-far(a))[0]
  Object.assign(s.players.find(p=>p.ghost)!,origin,{yaw:origin.z>0?0:Math.PI})
  const add=(v:Point,kind:number)=>s.loot.push({...v,kind,taken:false})
  shuffle(ornamentSites).slice(0,2).forEach((v,i)=>add(v,i))
  shuffle(ticketSites).slice(0,3).forEach((v,i)=>add(v,i+2))
  for(const row of supplies)shuffle(row).forEach((v,i)=>add(v,[5,6,7,5,6][i]))
  s.print=team.map(()=>0);s.cut=team.map(()=>0)
  s.phase='loading'
}
const countdown=(value:number)=>value<=step+1e-8?0:value-step
function move(s:State,p:Player,u:Input){
  p.moving=false;p.yaw=u.yaw
  for(const k of ['hurt','boost','recover'] as const)p[k]=countdown(p[k])
  if(p.life!=='free')return
  if(p.ride){
    p.ride=countdown(p.ride)
    p.x=docks[1-p.from].x+(docks[p.from].x-docks[1-p.from].x)*p.ride/5
    return
  }
  if(u.c&&!inVent(p))p.crouch=!p.crouch
  if(!p.ghost){
    if(u.lamp)p.light=!p.light
    if(p.light){p.battery=Math.max(0,p.battery-step);if(!p.battery)p.light=false}
    if(u.drink&&p.drinks){p.drinks--;p.boost=5}
    if(u.med&&p.med&&p.hp===1&&!p.heal)p.heal=3
    if(p.heal){
      p.heal=countdown(p.heal)
      if(!p.heal){p.med--;p.hp=2}
      return
    }
  }
  const norm=Math.hypot(u.f,u.r)
  if(!norm)return
  const walk=p.ghost?3.85:3.45
  const speed=(p.crouch?walk*(inVent(p)?1:.54):u.run?(p.ghost?5.65:5.05):walk)
    *(p.recover?.3:1)*(p.boost?1.45:1)
  const dx=(Math.sin(p.yaw)*u.f+Math.cos(p.yaw)*u.r)*speed*step/norm/3
  const dz=(-Math.cos(p.yaw)*u.f+Math.sin(p.yaw)*u.r)*speed*step/norm/3
  const start={x:p.x,z:p.z}
  for(let i=0;i<3;i++){
    if(free(p.x+dx,p.z,p.crouch,s.launched))p.x+=dx
    if(free(p.x,p.z+dz,p.crouch,s.launched))p.z+=dz
  }
  p.moving=gap(start,p)>.002
}
function strike(s:State,p:Player){
  const target=living(s).filter(a=>{
    const d=gap(a,p)
    const dot=(a.x-p.x)*Math.sin(p.yaw)-(a.z-p.z)*Math.cos(p.yaw)
    return a.life==='free'&&!a.ride&&d<=2.2&&(!s.launched||!blocked(p,a,sled,0))&&dot>=d*.48&&clear(p,a)
  }).sort((a,b)=>gap(a,p)-gap(b,p))[0]
  p.hit=!!target;p.recover=target?3:2
  if(!target)return
  target.heal=0;target.hurt=.6;target.boost=5
  if(!--target.hp){
    target.life='down';target.light=false;drop(s,target)
    tell(s,target.name+' 倒地了')
  }
}
function close(p:Player,b:Box){return distance(p.x,p.z,b)<1.45&&clear(p,b,b)}
function mark(p:Player,action:string,progress:number){p.action=action;p.progress=progress}
function kill(s:State,p:Player){
  p.life='dead';p.ttl=0
  tell(s,p.name+' 被淘汰了')
  s.players.find(a=>a.ghost)!.kills++
}
type Station={p:Player,i:number,previous:number}
function processJobs(s:State,workers:Station[],jobs:number[],limit:number,verb:string){
  // Reserve partial tickets for returning workers before allocating free
  // tickets to newcomers. An interrupted ticket can move between machines.
  const queue=jobs.map((n,i)=>({n,i})).filter(t=>t.n<10).sort((a,b)=>b.n-a.n)
  const used=new Set<number>()
  let slots=limit-done(jobs)
  for(const {p,i,previous} of workers.sort((a,b)=>Number(b.previous>=0)-Number(a.previous>=0))){
    if(used.has(i)){p.hint='机器占用中';continue}
    if(slots<=0){p.hint=verb==='剪票根'&&done(jobs)<living(s).length?'等待打印礼签':'已全部完成';continue}
    used.add(i);slots--
    const index=queue.findIndex(t=>t.i===previous)
    const j=queue.splice(Math.max(0,index),1)[0].i
    p.job=jobs[j]+step>=9.999?-1:j
    jobs[j]=Math.round((jobs[j]+step)*100)/100
    mark(p,verb,jobs[j]/10)
    if(jobs[j]===10)tell(s,p.name+' 完成了'+verb)
  }
}
export function tick(s:State,inputs:Map<number,Input>){
  if(s.phase==='select'&&s.players.length>1&&s.players.every(p=>p.locked))prepare(s)
  if(s.phase==='loading'&&s.players.every(p=>p.ready)){s.phase='count';s.time=-3}
  if(s.phase==='count'){s.time+=step;if(s.time>=0)s.phase='play';return}
  if(s.phase!=='play')return
  s.time+=step
  const printers:Station[]=[],snips:Station[]=[],decor:Player[]=[],wire:Player[]=[]
  const team=living(s),ghost=s.players.find(p=>p.ghost)!
  const use=(p:Player)=>inputs.get(p.id)??idle(p.yaw)
  for(const p of s.players){
    p.hint=''
    move(s,p,use(p))
    if(p.life==='bag'&&(p.ttl=countdown(p.ttl))===0)kill(s,p)
  }
  if(use(ghost).swing&&!ghost.recover)strike(s,ghost)
  const saved=new Set<number>()
  for(const p of [ghost,...team]){
    const u=use(p),prev=p.action,prevProgress=p.progress,job=p.job
    p.action='';p.progress=0;p.job=-1
    const offer=(label:string)=>{p.hint=label;return u.tap||u.use}
    if(p.life==='aboard'){
      p.hint='已登车 · E 下车'
      if(u.tap)p.life='free'
      continue
    }
    if(p.life!=='free')continue
    if(p.ride){mark(p,'空中转运',1-p.ride/5);continue}
    if(p.heal){mark(p,'使用急救包',1-p.heal/3);continue}
    if(p.ghost){
      if(p.recover){mark(p,p.hit?'整理武器':'收招',1-p.recover/(p.hit?3:2));continue}
      if(docks.some(a=>gap(p,a)<1.45))p.hint='吊带仅供幸存者使用'
      const victim=team.find(a=>a.life==='down'&&gap(p,a)<1.8&&clear(p,a))
      if(victim&&offer(victim.bagged?'E 处决':'E 装入麻袋')){
        if(victim.bagged)kill(s,victim)
        else{
          victim.life='bag';victim.ttl=30;victim.bagged=true
          tell(s,victim.name+' 被装袋 · 30 秒内营救')
        }
      }
      continue
    }
    const bag=team.find(a=>a.life==='bag'&&gap(p,a)<1.85&&clear(p,a))
    if(bag){
      const label='营救 '+bag.name+' #'+bag.id
      if(saved.has(bag.id)){p.hint='队友正在营救';continue}
      if(offer('长按 E 营救 '+bag.name)){
        saved.add(bag.id)
        mark(p,label,(prev===label?prevProgress:0)+step/5)
        if(p.progress>=1){bag.life='free';bag.hp=1;bag.ttl=0;tell(s,bag.name+' 已获救')}
      }
      continue
    }
    const dock=docks.findIndex(a=>gap(p,a)<1.45&&clear(p,a))
    if(dock>=0){
      if(offer('E 乘吊带 · '+(dock?'退信处':'备件库'))&&u.tap){
        p.from=dock;p.ride=5;p.crouch=false;Object.assign(p,docks[dock])
      }
      continue
    }
    const loot=s.loot.filter(a=>!a.taken&&gap(a,p)<1.6&&clear(p,a)).sort((a,b)=>gap(a,p)-gap(b,p))[0]
    if(loot){
      if(offer('E 拾取 '+labels[loot.kind])){
        loot.taken=true
        if(loot.kind===5)p.med++
        else if(loot.kind===6)p.drinks++
        else if(loot.kind===7)p.battery+=60
        else{
          if(loot.kind===2||loot.kind===3)s.installed|=1<<loot.kind
          else p.has|=1<<loot.kind
          tell(s,p.name+' 取得'+labels[loot.kind])
        }
      }
      continue
    }
    if(close(p,tree)){
      if(p.has&3){
        if(offer('E 放置树饰')){s.installed|=p.has&3;p.has&=~3}
      }else if((s.installed&3)!==3)p.hint='需要挂饰球和星灯'
      else if(s.tree<40&&offer('长按 E 装饰圣诞树'))decor.push(p)
    }else if(close(p,lever)){
      if(powered(s)&&!s.launched){
        if(offer('E 拉下放行闸')){
          s.launched=true;tell(s,'放行闸开启 · 雪橇已到站')
          for(const a of s.players)if(distance(a.x,a.z,sled)<.31)a.z=sled.z+(a.z<sled.z?-1.3:1.3)
        }
      }else if(s.launched)p.hint='已放行'
      else if(p.has&16){if(offer('E 安装大电箱')){p.has&=~16;s.installed|=16}}
      else if(!(s.installed&16))p.hint='需要大电箱或点亮圣诞树'
      else if(offer('长按 E 接电'))wire.push(p)
    }else if(s.launched&&close(p,sled)){
      if(!access(s))p.hint='请先印好礼签并剪票'
      else if(offer('E 登上雪橇')&&u.tap){p.life='aboard';p.light=false}
    }else{
      const i=presses.findIndex(b=>close(p,b)),j=cutters.findIndex(b=>close(p,b))
      if(i>=0){
        if((s.installed&12)!==12)p.hint='需要姓名联和住址联'
        else if(offer('长按 E 打印礼签'))printers.push({p,i,previous:prev==='打印礼签'?job:-1})
      }else if(j>=0&&offer('长按 E 剪票根'))snips.push({p,i:j,previous:prev==='剪票根'?job:-1})
    }
  }
  for(const key of ['tree','wire'] as const){
    const workers=key==='tree'?decor:wire, max=key==='tree'?40:60
    if(!workers.length)continue
    s[key]=Math.min(max,Math.round((s[key]+step*(1+.25*(workers.length-1)))*10000)/10000)
    for(const p of workers)mark(p,key==='tree'?'装饰圣诞树':'闸门接电',s[key]/max)
  }
  const alive=living(s)
  processJobs(s,printers,s.print,alive.length,'打印礼签')
  processJobs(s,snips,s.cut,Math.min(alive.length,done(s.print)),'剪票根')
  for(const u of inputs.values())u.tap=u.med=u.swing=u.c=u.lamp=u.drink=false
  if(!alive.length)finish(s,false,'工厂里再也没有脚步声')
  else if(alive.every(p=>p.life==='aboard'))finish(s,true,alive.length+' 名幸存者乘雪橇离开了工厂')
}

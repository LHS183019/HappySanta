import {combat,voiceLevel} from './lan-combat'
import {stepInterval} from './lan-sound'
import {Foley} from './foley'
import {mixer} from './mixer'
import {powers,danger,patient} from './lan-powers'
import {shrines,gap,lockerFront,thresholds,inSight,syncDoors} from './lan-map'
import {merge} from './lan-delta'
import './lan.css'
import {stage} from './lan-art'
import {boxes,tree,lever,sleds,presses,cutters,cableZ,ventZ} from './lan-map'
import {initial,idle,living,powered,access,done,cutDone,labels,roster,type Player,type State} from './lan-rules'

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const screenRoot=$('screen'),canvas=$<HTMLCanvasElement>('stage')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const code=location.hash.slice(1)||location.pathname.split('/')[1]
const cache='santa-'+code
let key=sessionStorage.getItem(cache)||'',uid=0,urls:string[]=[],events:EventSource|undefined
let adapters:string[]=[],rtt=0
let state=initial(),me:Player|undefined,view:ReturnType<typeof stage>
let choice=-1,loading=false,menu=false,stale=false,dialog='',notice=0
let yaw=0,pitch=.19,edges=idle(),drag=false
const keys=new Set<string>()
function note(line:string){
  $('notice').textContent=line;clearTimeout(notice)
  notice=window.setTimeout(()=>$('notice').textContent='',3700)
}
async function post(op:string,data:object={}){
  const start=performance.now()
  const result=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({key,op,...data}),signal:AbortSignal.timeout(5000)})
  const value=await result.json()
  if(!result.ok)throw Error(value.error)
  if(op==='input'||op==='ping')rtt=(rtt||performance.now()-start)*.8+(performance.now()-start)*.2
  return value
}
function send(op:string,data:object={}){
  return post(op,data).catch(err=>note(err.message))
}
const button=(op:string,text:string,css='')=>'<button data-op="'+op+'" class="'+css+'">'+text+'</button>'
const header='<div class="seal">✦　HAPPY SANTA　 /　局域网对抗</div>'
function splash(){
  screenRoot.innerHTML='<div class="cover"><main>'+header+'<h1>圣诞夜班</h1><p>一名追猎者　 /　至多四名幸存者</p>'+
    '<form><label for="name">值班人姓名</label><input id="name" maxlength="12" autocomplete="nickname" required placeholder="输入名字">'+
    '<button class="primary">'+(location.hash?'创建房间':'加入房间')+'　→</button></form>'+
    '<small>IPv6 LAN　 ·　 2 – 5 人　 ·　 工厂</small></main></div>'
  $<HTMLInputElement>('name').value=localStorage.getItem('nightName')||''
  screenRoot.querySelector('form')!.onsubmit=e=>{
    e.preventDefault()
    const name=$<HTMLInputElement>('name').value
    localStorage.setItem('nightName',name)
    unlock();void connect('join',name)
  }
}
async function connect(op:string,name=''){
  try{
    const data=await post(op,{code,name})
    uid=data.id;key=data.key;urls=data.urls;adapters=data.adapters
    sessionStorage.setItem(cache,key)
    events?.close();events=new EventSource('/events?key='+key)
    events.onmessage=e=>receive(merge(state,JSON.parse(e.data)))
    events.onerror=()=>{stale=true;endAudio();clearKeys();note('正在恢复与房主的连接…')}
  }catch(err){
    if(op==='resume'){key='';endAudio();sessionStorage.removeItem(cache);splash()}
    note((err as Error).message)
  }
}
function resetView(){
  endAudio()
  events?.close();events=undefined
  sessionStorage.removeItem(cache);key='';uid=0;me=undefined;state=initial()
  dialog='';loading=menu=stale=false;choice=-1;clearKeys();document.exitPointerLock?.()
  splash()
}
let dirty=false,spectating=-1
function watch(s:State){
  return s.players.find(p=>p.id===spectating&&!p.ghost&&p.life!=='dead')??s.players.find(p=>!p.ghost&&p.life!=='dead')
}
function limitView(){
  if(!me?.working)return
  const a=yaw-me.workYaw
  yaw=me.workYaw+Math.max(-Math.PI/2,Math.min(Math.PI/2,Math.atan2(Math.sin(a),Math.cos(a))))
}
function receive(s:State){
  const prior=state,old=state.phase,prev=me,wasLaunched=state.launched,installed=state.installed
  if(s.players.length<state.players.length)mix.silencePrayer()
  const doors=state.doors
  syncDoors(s.doors)
  state=s;stale=false
  me=s.players.find(p=>p.id===uid)
  if(!me)return resetView()
  if(me.life!=='dead')mix.listenAs(me.ghost)
  if(me.ghost!==prev?.ghost)choice=me.ghost?3:0
  if(old!==s.phase){
    if(s.phase==='play'&&me.ghost)mix.voice(me.hero,'intro')
    if(old==='play')endAudio()
    clearKeys();menu=false;dialog=''
    if(!['play','count'].includes(s.phase))document.exitPointerLock?.()
    if(s.phase==='lobby'||s.phase==='select')loading=false
  }
  if(s.phase==='select'&&(old!==s.phase||prev?.ghost!==me.ghost||choice<0)){
    choice=me.hero>=0?me.hero:me.ghost?3:0
  }
  if(['loading','play','count','end'].includes(s.phase)&&!loading){
    yaw=me.yaw;pitch=.19
    view.build(s);loading=true
  }
  if(s.phase==='loading'&&!me.ready&&(!prev||old!=='loading'||performance.now()-lastReady>900)){
    lastReady=performance.now()
    void send('ready')
  }
  if(prev&&s.phase==='play'){
    if(doors!==s.doors&&old==='play')s.doors.forEach((v,i)=>{
      if(doors[i]===v||v<0||v>1)return
      const b=thresholds[i],level=1-gap(me!,b)/14
      if(level>0)mix.play(v?'latchDoor':'swingDoor',panFrom(me!,b),level)
    })
    if(me.life==='dead'){
      const target=watch(s)
      spectating=target?.id??-1
      if(target)yaw=target.yaw
    }else spectating=-1
    if(me.working&&!prev.working){yaw=me.workYaw;pitch=.19}
    limitView()
    const listener=me.life==='dead'?watch(s)??me:me
    sound(prior.players.find(a=>a.id===listener.id)??listener,listener,prior)
    if(prev.locker<0&&me.locker>=0){yaw=lockerFront[me.locker]>0?Math.PI:0;pitch=.1}
    if(!wasLaunched&&s.launched)mix.play('gate')
    if((s.installed&~installed)&4)mix.play('name')
    if((s.installed&~installed)&8)mix.play('address')
    if(me.searchTime||me.pack>=0||me.channel||me.wrap){
      const turn=me.yaw-yaw
      yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*.32
      pitch+=(.18-pitch)*.32
    }
  }
  if(s.phase==='play')dirty=true
  else render()
}
const status=(p:Player)=>p.life==='bag'?'麻袋 '+Math.ceil(p.ttl)+'s':p.life==='dead'?'淘汰':p.life==='down'?'倒地':p.life==='aboard'?'已上车':p.hp===1?'受伤':'健康'
function seats(){
  const select=state.phase==='select'
  return Array.from({length:5},(_,i)=>{
    const p=state.players[i]
    if(!p)return '<li class="empty">0'+(i+1)+'　等待加入</li>'
    const role=p.ghost?'追猎者':'幸存者'
    const swap=select&&me!.id===state.owner&&!me!.locked&&!p.locked&&p!==me
    return '<li><span><b class="'+(p.ghost?'scarlet':'')+'">'+role+'</b>　'+esc(p.name)+(p.id===state.owner?' ♛':'')+(p===me?' · 你':'')+
      '</span><span>'+(select?(p.hero>=0?roster[p.hero]:'待选')+(p.locked?' ✓':''):'已到场')+
      (p.bot&&!select&&me!.id===state.owner?button('remove-'+p.id,'移除','mini'):'')+(swap?button('swap-'+p.id,'换位','mini'):'')+'</span></li>'
  }).join('')
}
function invites(){
  if(!urls.length)return '<p>未发现可分享的 IPv6 地址，请检查网卡。</p>'
  return '<label for="invite">邀请链接　 ·　 选择同一网卡的地址</label><div class="share"><select id="invite">'+
    urls.map((url,i)=>'<option value="'+esc(url)+'">'+esc(adapters[i])+(url.includes('[fe80:')?' · 联机加入 ':' · 浏览器 ')+esc(url)+'</option>').join('')+'</select>'+button('copy','复制')+'</div>'+
    '<small>fe80 地址请用「联机加入」。普通链接打不开时也可用它直连。</small>'
}
const preferences=()=>button('look','滤镜 · '+view.look(),'mini')+button('grade','导入画面','mini')+button('resetGrade','还原画面','mini')+button('sounds','录音带','mini')
function room(p:Player){
  const owner=p.id===state.owner
  const select=state.phase==='select'
  const intro='<div class="cover '+(select?'select':'')+'"><main>'+header+'<h2>'+(select?'确认身份':'夜班候场室')+'</h2><ol>'+seats()+'</ol>'
  const exit=button('leave','离开房间','link')
  if(!select)return intro+preferences()+(owner?invites():'')+'<div class="bottom">'+
    (owner&&state.players.length<5?button('bot','＋ 机器人','mini'):'')+(owner?button('start','开始选角　→','primary'):'等待房主开始选角')+exit+'</div></main></div>'
  const roles=roster.map((name,i)=>(i>=3)===p.ghost?button('hero-'+i,name,i===choice?'active':''):'').join('')
  return intro+'<small>♛ 房主　 ·　 双方未确认时可换位</small><div class="bottom">'+
    (owner?button('reset','撤回候场室','link'):'')+exit+'</div>'+(owner&&state.players.length<5?invites():'')+'</main><aside><div class="seal">'+(p.ghost?'追猎者':'幸存者')+'　/　'+
    (p.ghost?'选择保密':'共同逃生')+'</div><h2>'+roster[choice]+'</h2><div class="roles">'+roles+'</div>'+
    '<div class="trait"><b>'+powers[choice][0]+'</b><br>'+powers[choice][1]+'</div>'+
    (p.locked?'<p>✓ 已确认，等待其他人</p>':button('lock','确认角色','primary'))+
    '<small>'+(state.players.length<2?'还需要一位玩家。邀请链接仍有效。':'全员确认后自动进入工厂')+'</small></aside></div>'
}
function tactical(ctx:CanvasRenderingContext2D,p:Player){
  const c=ctx;c.clearRect(0,0,1440,680)
  c.save();c.translate(372,366);c.scale(10,10)
  function rect(x:number,z:number,w:number,h:number,col:string){
    c.fillStyle=col;c.fillRect(x-w/2,z-h/2,w,h)
  }
  function text(label:string,x:number,z:number,col='#ffd991',size=1.65){
    c.font='bold '+size+'px sans-serif';c.textAlign='center';c.lineWidth=.53;c.strokeStyle='#132525'
    c.strokeText(label,x,z);c.fillStyle=col;c.fillText(label,x,z)
  }
  for(const x of [0,40,80])rect(x,0,40,34,'#263b39')
  for(const b of boxes){
    if(b.kind==='gate'||b.kind==='sled'&&!state.launched)continue
    const wall=b.kind==='wall'
    rect(b.x,b.z,Math.max(.45,b.w),Math.max(.45,b.d),wall?'#c0b693':'#496461')
  }
  rect(20.5,ventZ,17,1.5,'#478786');rect(57,cableZ,26,1.5,'#915738')
  text('C 通风管',20.5,ventZ+.45);text('E 吊带',57,cableZ+.45)
  text('树',tree.x,tree.z);text('放行闸',lever.x,lever.z)
  if(state.launched)for(const sled of sleds)text('雪橇',sled.x,sled.z)
  for(const a of presses)text('压印',a.x,a.z)
  for(const a of cutters)text('剪票',a.x,a.z)
  if(p.ghost&&p.hero===8)for(const a of shrines)text('祈祷',a.x,a.z,'#fff4aa')
  if(!p.ghost)for(const a of state.players){
    if(a.id===p.id||a.ghost||a.life!=='down'&&a.life!=='bag')continue
    c.beginPath();c.arc(a.x,a.z,.78,0,7)
    c.fillStyle='#ff6560';c.fill()
    text(a.name+(a.life==='bag'?' · 麻袋':' · 倒地'),a.x,a.z-1.4,'#fff')
  }
  c.restore()
}
const bar=(value:number)=>'<i><em style="width:'+Math.round(100*value)+'%"></em></i>'
// Line drawings share the paper checklist's ink and gold.
const paths=[
  'M3 12l3-6 4 1-1 4 4-1 3-6 4 2-2 9-7 5-7-2Z',
  'M14 2 4 14h7l-1 8 10-12h-7Z',
  'M8 3h8v5h5v8h-5v5H8v-5H3V8h5z',
  'M12 2c2 6-5 7-2 12l6-7c0 4 5 6 3 11-4 7-17 3-14-5l2-4 1 3z',
  'M1 12Q12-3 23 12 12 27 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  'M3 9h18v4H3zM5 13v8h14v-8M12 21V9C2 9 6-1 12 9c6-10 10 0 0 0',
  'M3 21 16 8M13 5l6 6 3-3-6-6zM2 8l4 1M12 20l3-5M5 3l3 3',
  'M3 3l18 18M5 7l-4 5q6 8 14 6M9 5q8-2 14 7l-4 4M9 10q-2 5 4 5',
  'M12 2Q5 10 12 10 19 10 12 2ZM8 12h8v8H8zM4 21h16M3 6l2 2M21 6l-2 2',
  'M12 2l-7 9h4l-6 7h18l-6-7h4zM12 18v4',
  'M4 5h16v15H4zM10 2H6M18 2h-4M14 8l-4 5h4l-3 4',
  'M3 3h10l8 8-10 10-8-8zM7 7h1M10 15l5-5',
  'M9 16 20 3M4 3l11 13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  'M7 3h10l1 3v13l-1 2H7l-1-2V6zM7 6h10M7 18h10M14 8l-4 4h4l-4 4',
  'M3 8h18v12H3zM8 8V5h8v3M3 13h18M12 12v3',
  'M3 13q-1-9 9-9t9 9q-9 10-18 0M8 11h1m6 0h1M9 15q3 2 6 0',
  'M5 8 2 4q0 7 4 7M19 8l3-4q0 7-4 7M5 11q7-12 14 0v5q-7 10-14 0ZM9 16h1m4 0h1',
  'M3 12C0 4 10 2 10 7h4c0-5 10-3 7 5 4 12-22 12-18 0ZM7 9h1m8 0h1M7 14q5 4 10 0',
  'M4 8h16v12H4zM4 8l8 7 8-7',
  'M12 2l3 7 7 2-6 4 1 7-5-4-5 4 1-7-6-4 7-2z'
]
const icons=paths.map(d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>')
const sec=(n:number)=>Math.ceil(n)+'s'
const panels=['orders','team','talent','inventory','prompt','latency','challenge','layer']
const panelCache=new Map<string,string>()
function update(id:string,html:string){
  if(panelCache.get(id)===html)return
  $(id).innerHTML=html
  panelCache.set(id,html)
}
let aim:HTMLElement|undefined
let shown:State|undefined
function matchHUD(p:Player,s:State){
  if(dialog!=='match'){
    dialog='match';panelCache.clear();shown=undefined
    screenRoot.innerHTML='<div id="match" class="hud"><div id="slats" hidden></div><div id="pulse"></div><div class="aim" id="aim"></div>'+
      panels.map(id=>'<div id="'+id+'" class="'+id+'"></div>').join('')+'</div>'
    aim=$('aim')
  }
  const team=living(s),need=team.length,ghost=s.players.find(a=>a.ghost)
  const goal=access(s)?'登车 '+team.filter(a=>a.life==='aboard').length+' / '+need:
    powered(s)?s.launched?'雪橇已到站':'前往三区拉闸':'点亮树或接电'
  const task=(i:number,name:string,n:string,ready:boolean)=>'<span class="'+(ready?'lit':'')+'">'+icons[i]+name+' '+(ready?'✓':n)+'</span>'
  const printed=done(s.print),cut=cutDone(s)
  // Skip assembling SVG and escaped names while only positions change.
  const prior=shown
  if(!prior||prior.installed!==s.installed||prior.launched!==s.launched||(prior.tree>=40)!==(s.tree>=40)||
    (prior.wire>=60)!==(s.wire>=60)||done(prior.print)!==printed||cutDone(prior)!==cut||
    prior.players.length!==s.players.length||s.players.some((a,i)=>{
      const b=prior.players[i]
      return a.id!==b.id||a.life!==b.life||a.hp!==b.hp||a.has!==b.has||Math.ceil(a.ttl)!==Math.ceil(b.ttl)
    })){
    shown=s
    update('orders','<b>'+goal+'</b><div>'+task(9,'树饰','',s.tree>=40)+task(10,'电闸','',s.wire>=60)+
      task(11,'礼签',printed+'/'+need,printed>=need)+task(12,'剪票',cut+'/'+need,cut>=need)+'</div>'+
      (p.ghost?'':'<small>'+['球','星','姓名联','住址联','电箱'].map((name,i)=>{
        if(powered(s)&&i!==2&&i!==3)return ''
        const bit=1<<i,owner=team.find(a=>a.has&bit)
        return '<span class="'+(s.installed&bit?'lit':owner?'held':'')+'">'+name+
          (s.installed&bit?'✓':owner?' · '+(owner===p?'我':esc(owner.name)):'')+'</span>'
      }).join('')+'</small>'))
    update('team',s.players.filter(a=>!a.ghost).map(a=>'<div class="'+(a.life==='dead'?'lost':a.hp<2?'scarlet':'')+'">'+
      icons[15+a.hero]+'<div>'+(p.life==='dead'&&team.includes(a)?'<kbd>'+(team.indexOf(a)+1)+'</kbd> ':'')+esc(a.name)+'<small>'+status(a)+'</small></div></div>').join(''))
  }
  const supply=(i:number,n:number,k:string,title:string)=>n?'<span aria-label="'+title+' ×'+n+'">'+icons[i]+'<b>'+n+'</b><kbd>'+k+'</kbd></span>':''
  update('inventory',p.ghost||p.life==='dead'?'':supply(13,p.drinks,'1','饮料')+supply(2,p.med,'2','急救')+
    supply(14,Math.ceil(p.tool),'秒','维修箱')+(p.boost?'加速 '+sec(p.boost):'')+
    labels.map((name,i)=>p.has&(1<<i)?'<span aria-label="'+name+'">'+icons[[9,19,18,18,10][i]]+'</span>':'').join(''))
  let value='',fill=1
  const power=p.hero
  if(p.active){value=(power===4?'Q 收回 ':'狂热 ')+sec(p.active);fill=p.active/(power===3?12:25)}
  else if(p.cool){value='冷却 '+sec(p.cool);fill=1-p.cool/([50,45,8,30][power-3])}
  else if(power===3||power===4)value='<kbd>Q</kbd>'
  else if(power===5||power===6)value='<kbd>Q</kbd>'
  else if(power===7){
    value=p.reveal?'渐显 '+sec(p.reveal):p.still>=10?'已隐身':p.still?'渐隐 '+sec(10-p.still):''
    fill=Math.max(p.still/10,p.veil*p.reveal/3)
  }
  if(p.grace){value='倒地 '+sec(p.grace);fill=p.grace/10}
  if(p.stuck){value='定身 '+sec(p.stuck);fill=p.stuck/5}
  const extra=power===5?s.gifts.map((b,i)=>'<kbd>'+(i+1)+'</kbd> '+(!b?'空':(p.alarm&(1<<i))?'<b class="scarlet">感应</b>':'长按传送')).join('　'):
    power===7?(p.crouch?'无预警':'警戒减半'):power===2&&p.med?'可自救':power===1?'工作 ×'+(p.tool?'1.56':'1.25'):power===8?'移速 +15%':power===6?'攻距 +30%':''
  const faith=!p.ghost&&ghost?.hero===8?'<div class="faith '+(p.penance||p.faith<20?'scarlet':'')+'">'+
    (p.penance?'赎罪 '+Math.floor(p.prayed)+' / 15s · '+sec(p.penance):'虔诚 '+sec(p.faith))+bar(p.penance?p.penance/60:p.faith/120)+'</div>':''
  update('talent',p.life!=='free'&&p.life!=='down'?'':faith+'<div class="ability"><div><b>'+powers[power][0].split(' · ')[0]+'</b><small>'+value+' '+extra+'</small></div>'+
    '<div class="dial">'+icons[power]+'</div></div>')
  const dial=$('talent').querySelector<HTMLElement>('.dial')
  if(dial)dial.style.setProperty('--fill',Math.round(fill*100)+'%')
  const incoming=!p.ghost&&ghost?.warpLeft&&s.gifts.some((b,i)=>b&&i===ghost.warp&&gap(p,b)<9)
  const tint=p.stuck?'100,214,255':p.active&&power===4?'108,171,224':'213,37,21'
  const strength=(p.stuck||p.grace||p.active||incoming)?.68:danger(p,ghost)*.78
  $('pulse').style.boxShadow=strength?'inset 0 0 13vw rgba('+tint+','+strength.toFixed(2)+')':''
  $('match').classList.toggle('hurt',!!p.hurt)
  const pov=p.life==='dead'?watch(s)??p:p
  const slats=$('slats'),hideSlats=pov.locker<0||ghost?.search===pov.locker&&ghost.searchTime<=2.19
  if(slats.hidden!==hideSlats)slats.hidden=hideSlats
  const a=patient(s,p)
  const med=a&&!p.heal?'2 '+(p.life==='down'?'自救':a===p?'治疗自己':'治疗 '+esc(a.name)+(p.hp===1?' · Shift+2 自疗':'')):''
  const line=p.life==='bag'?'麻袋中 · '+sec(p.ttl):p.life==='dead'?'观战 · '+pov.name+'　← / → 切换　数字键直达':p.life==='down'?'倒地':p.hint
  const timed=p.action&&(!p.ghost||p.warpLeft)&&!p.ride
  const prompt=p.stall?'校准失败 · 回退 3 秒':p.recover?'':p.action||line
  update('prompt',esc(prompt)+(timed?bar(0):med?'<small>'+med+'</small>':''))
  if(timed)$('prompt').querySelector('em')!.style.width=(100*p.progress).toFixed(2)+'%'
  update('latency',rtt?Math.round(rtt)+' ms':'…')
  update('challenge',p.qte?'<div class="check"><i><b></b><b></b><strong></strong><em></em></i></div>':'')
  if(p.qte){
    const dial=$('challenge').querySelector('i')!
    dial.style.setProperty('--zone',100*p.zone+'%')
    dial.style.setProperty('--second',100*p.second+'%')
    dial.style.setProperty('--perfect',100*p.perfect+'%')
    dial.classList.toggle('passed',p.passed)
    dial.querySelector('em')!.style.left=100*(1-p.qte/2)+'%'
  }
  update('layer',overlay())
  const plan=$<HTMLCanvasElement>('plan')
  if(plan){
    const signature=[s.launched,...team.map(a=>a.life==='down'||a.life==='bag'?[a.id,a.life,a.x,a.z]:'')].join('|')
    if(plan.dataset.drawn!==signature){
      tactical(plan.getContext('2d')!,p)
      plan.dataset.drawn=signature
    }
  }
}
function play(p:Player){
  const s=state
  if(s.phase==='loading'||s.phase==='count'){
    return '<div class="veil"><div class="seal">厂区全开　 /　 '+(p.ghost?'追猎者':'幸存者')+'</div><h1>'+
      (s.phase==='count'?Math.ceil(-s.time):'装载中')+'</h1><p>'+(p.ghost?'左键挥击　 ·　 E 装袋或处决':'Tab 找任务　 ·　 点 E 工作　 ·　 空格或左键依次命中两段黄条　 ·　 长按 E 救人　 ·　 2 急救')+'</p><small>WASD 移动　 ·　 '+(p.ghost?'':'Shift 跑　 ·　 ')+'C 蹲下　 ·　 点击画面锁定视角</small>'+
      (s.phase==='loading'&&s.owner===p.id?button('reset','返回候场室','link'):'')+'</div>'
  }
  if(s.phase==='end')return '<div class="veil">'+header+'<h1>'+(s.win?'雪夜出逃':'全员失踪')+'</h1><p>'+esc(s.reason)+'</p><ol>'+
    s.players.map(a=>'<li>'+esc(a.name)+'　'+roster[a.hero]+'<b>'+(a.ghost?'淘汰 '+a.kills:status(a))+'</b></li>').join('')+'</ol>'+
    (s.owner===p.id?button('reset','返回候场室','primary'):'等待房主重新开房')+button('leave','离开','link')+'</div>'
  return ''
}
function overlay(){
  if(menu)return '<div class="veil"><h2>对局仍在进行</h2><p>WASD 移动　 '+(me?.ghost?'左键或空格挥击　 E 搜柜或装袋':'Shift 奔跑　 E 互动　 1 饮料　 2 急救')+'　 C 切换蹲姿　 鼠标转向</p>'+
    '<p>左右方向键也能转向　 ·　 Tab 查看厂区图</p>'+preferences()+button('go','继续','primary')+
    (state.owner===uid?button('reset','结束本局并返回候场室','link'):'')+button('leave','退出房间','link')+'</div>'
  if(keys.has('Tab'))return '<div class="map"><div class="seal">01　包装大厅　　　　　　　　　02　货架库　　　　　　　　　03　装车站</div>'+
    '<canvas id="plan" width="1440" height="680"></canvas><p>挂饰球 ＋ 星灯 → 装饰树　 或　 大电箱 → 接电　 →　拉闸</p><p>姓名联 ＋ 住址联 → 打印 → 剪票　 ·　 人齐登车</p></div>'
  return ''
}
function render(){
  if(!me)return
  if(state.phase==='play')return matchHUD(me,state)
  const page=['lobby','select'].includes(state.phase)?room(me):play(me)
  const html=page
  if(dialog!==html){
    const index=$<HTMLSelectElement>('invite')?.selectedIndex
    screenRoot.innerHTML=dialog=html
    if(index!==undefined&&$('invite'))$<HTMLSelectElement>('invite').selectedIndex=index
  }
  if($('plan'))tactical($<HTMLCanvasElement>('plan').getContext('2d')!,me)
}

const foley=new Foley(),mix=mixer(foley,false,true)
let beat=0,inChase=false,releaseAt=0
const panFrom=(p:Player,a:{x:number,z:number})=>((a.x-p.x)*Math.cos(yaw)+(a.z-p.z)*Math.sin(yaw))/Math.max(1,gap(p,a))
function endAudio(){
  lastListener=-1;mix.workSound();inChase=false;releaseAt=0;mix.chase(false);mix.stopIdle();footsteps.clear();toolsAt.clear();mix.silencePrayer()
}
function unlock(){
  if(!foley.ctx){foley.start();mix.start()}
  else if(foley.ctx.state==='suspended')void foley.ctx.resume()
}
const footsteps=new Map<number,number>()
const toolsAt=new Map<number,number>()
let lastListener=-1
function sound(old:Player,p:Player,prior:State){
  if(!foley.ctx||foley.ctx.state!=='running')return
  mix.listenAs(p.ghost)
  const g=state.players.find(a=>a.ghost),risk=danger(p,g),now=foley.ctx.currentTime
  if(!inChase&&risk>.55&&g&&p.locker<0&&inSight(g,p,state.launched))inChase=true
  if(risk>=.36)releaseAt=now+2
  if(now>=releaseAt||p.life!=='free')inChase=false
  mix.chase(inChase)
  if(risk&&now>=beat){
    beat=now+1.04-risk*.69
    for(const t of [0,.137])foley.hit(110,.15,.04+.43*risk,t,false,39)
  }
  const hidden=p.locker>=0&&!(g?.search===p.locker&&g.searchTime<=2.19)
  mix.prayer(-1,hidden?.62:0,0)
  for(const a of state.players){
    const before=prior.players.find(b=>b.id===a.id)
    // The head has already returned to the body in the hit snapshot.
    const origin=before&&a.bites>before.bites?before:a
    const gain=a===p?1:Math.max(0,1-gap(p,origin)/15)
    const voiceGain=a.ghost?voiceLevel(a,gap(p,origin),a===p):gain
    if(a.ghost)mix.trackIdle(a===p?0:panFrom(p,a),voiceGain)
    if(before&&gain){
      const side=a===p?0:panFrom(p,origin)
      if(a.ghost)combat(mix,before,a,side,gain,voiceGain,state.players.some(s=>danger(s,a)>0),state.players)
      else if(a.life==='down'&&before.life!=='down')mix.voice(a.hero,'down',side,gain)
      else if(a.hurt>before.hurt||a.hp<before.hp&&a.life==='free')mix.voice(a.hero,'pain',side,gain)
      if(a.working&&a.action!=='装饰圣诞树'&&!a.stall&&(!before.working||now>=(toolsAt.get(a.id)??0))){
        const cut=a.action==='剪票根',press=a.action==='打印礼签'
        mix.play(cut?'cut':press?'press':'repair',side,gain*.67,.94+.12*Math.random())
        toolsAt.set(a.id,now+(press?1.38:cut?1.04:.78)/(a.hero===1?1.25:1))
      }
    }
    const praying=a.action==='祈祷'||a.action==='赎罪'
    mix.prayer(a.id,praying?Math.max(0,1-gap(p,a)/12):0,praying?panFrom(p,a):0)
    if(!a.moving||a.locker>=0||a.life!=='free'||a.ride||a.crouch&&a!==p||now-(footsteps.get(a.id)??-Infinity)<stepInterval(a))continue
    const level=a===p?a.crouch?.24:.82:Math.max(0,1-gap(p,a)/12)
    if(!level)continue
    const pan=((a.x-p.x)*Math.cos(yaw)+(a.z-p.z)*Math.sin(yaw))/6
    if(a.ghost)mix.ghostStep(a.hero,pan,level,a.run&&!a.recover?1.13:1)
    else mix.footstep(a,level,a.run?1.14:1,pan)
    footsteps.set(a.id,now)
  }
  if(old.locker!==p.locker)mix.play(p.locker>=0?'hinge':'leave')
  if(p.stuck>old.stuck)mix.play('freeze')
  if(!old.penance&&p.penance>0)mix.play('penanceStart')
  if(p.feedback!==old.feedback)mix.play(p.result<0?'miss':p.result===1?'calibrate':p.result===3?'perfectCheck':'checkDone')
  if(p.working&&old.untilCheck>.45&&p.untilCheck<=.45)mix.play('warning')
  if(g?.hero===7&&g.still>=10&&(prior.players.find(a=>a.id===g.id)?.still??10)<10)mix.play('hushWang')
  if(p.action!==old.action||lastListener!==p.id){
    lastListener=p.id
    if(p.action==='祈祷'||p.action==='赎罪')mix.play('pray')
    mix.workSound(p.heal?'bandage':p.action==='装饰圣诞树'?'decorate':p.action.startsWith('营救 ')?'wrap':undefined)
  }
  if(p.life==='aboard'&&old.life!=='aboard')mix.play('boat')
  const wrap=p.wrap|| (p.pack>=0?p.progress:0),before=old.wrap||(old.pack>=0?old.progress:0)
  if(wrap>=.38&&before<.38)mix.play('wrap')
  if(wrap>=.79&&before<.79)mix.play('tie')
  if(p.alarm&~old.alarm||p.active>old.active||p.warpLeft>old.warpLeft)mix.play('lid')
  if(p.flourish>old.flourish)mix.play('tree')
  if(p.channel!==old.channel&&p.hero===5)mix.play('lid')
  if(p.has&~old.has||p.med>old.med||p.drinks>old.drinks||p.tool>old.tool)mix.play('star')
}
function lock(){
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{ /* drag to turn */ }
}
screenRoot.addEventListener('click',async e=>{
  const op=(e.target as HTMLElement).closest('button')?.dataset.op
  if(!op)return
  unlock()
  if(op==='look'){view.toggle();render()}
  else if(op==='grade'){
    const file=document.createElement('input')
    file.type='file';file.accept='.json'
    file.onchange=async()=>{
      const selected=file.files?.[0]
      if(!selected)return
      try{
        const saved=view.importGrade(await selected.text())
        render();note(saved?'画面已应用到本机':'画面已应用，本机无法保存设置')
      }catch{note('无法读取画面配置，请选择画面调节器导出的 JSON')}
    }
    file.click()
  }else if(op==='resetGrade'){
    view.importGrade();render();note('已恢复本机默认画面')
  }
  else if(op==='sounds')void mix.edit()
  else if(op==='copy'){
    const value=$<HTMLSelectElement>('invite').value
    try{await navigator.clipboard.writeText(value)}catch{
      const field=document.createElement('input')
      document.body.append(field);field.value=value;field.select()
      if(!document.execCommand('copy'))window.prompt('复制以下邀请链接',value)
      field.remove()
    }
    note('请把邀请链接发给同一局域网的伙伴')
  }else if(op.startsWith('remove-'))void send('removeBot',{id:Number(op.slice(7))})
  else if(op.startsWith('swap-'))void send('swap',{id:Number(op.slice(5))})
  else if(op.startsWith('hero-')){
    if(me?.locked)return
    choice=Number(op.slice(5));render();void send('choose',{id:choice})
  }else if(op==='lock')void send('choose',{id:choice,lock:true})
  else if(op==='leave'){await send('leave');resetView()}
  else if(op==='go'){menu=false;render();lock()}
  else if(op==='reset'){
    if(state.phase!=='play'||confirm('结束所有人的对局并返回候场室？'))void send('reset')
  }else void send(op)
})
function clearKeys(){
  keys.clear();edges=idle();drag=false
}
const active=()=>!mix.dialog.open&&state.phase==='play'&&!menu&&!stale
addEventListener('keydown',e=>{
  if(state.phase!=='play'||mix.dialog.open)return
  if(e.code==='Escape'&&!e.repeat){
    menu=!menu;clearKeys();if(menu)document.exitPointerLock?.();render()
    return
  }
  if(!active()||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='Tab')e.preventDefault()
  if(e.repeat)return
  if(me?.life==='dead'&&e.code!=='Tab'){
    const choices=living(state),index=choices.findIndex(a=>a.id===spectating)
    const dir=['KeyA','ArrowLeft'].includes(e.code)?-1:['KeyD','ArrowRight'].includes(e.code)?1:0
    const target=choices[dir?(index+dir+choices.length)%choices.length:Number(e.code.replace(/^Digit/,''))-1]
    if(target){spectating=target.id;dirty=true;e.preventDefault()}
    return
  }
  keys.add(e.code)
  if(e.code==='KeyE')edges.tap=true
  if(e.code==='KeyQ')edges.skill=true
  if(e.code==='KeyC')edges.c=true
  if(e.code==='Digit1')edges.drink=true
  if(e.code==='Digit2')edges.med=true
  if(e.code==='Space'){e.preventDefault();if(me?.ghost)edges.swing=true;else edges.check=true}
  void transmit()
  if(e.code==='Tab')render()
})
addEventListener('keyup',e=>{keys.delete(e.code);void transmit();if(e.code==='Tab')render()})
addEventListener('blur',clearKeys)
addEventListener('mousedown',e=>{
  if(!active()||keys.has('Tab')||(e.target as HTMLElement).closest('button'))return
  unlock()
  drag=true
  if(document.pointerLockElement!==canvas)lock()
  if(e.button===0&&me?.qte){edges.check=true;void transmit()}
  else if(e.button===0&&me?.ghost){edges.swing=true;void transmit()}
})
addEventListener('mouseup',()=>drag=false)
addEventListener('contextmenu',e=>{if(active())e.preventDefault()})
addEventListener('mousemove',e=>{
  if(!active()||me?.searchTime||me?.channel||me?.pack!==undefined&&me.pack>=0||me?.wrap||!drag&&document.pointerLockElement!==canvas)return
  yaw+=e.movementX*.003;limitView()
  pitch=Math.max(-.44,Math.min(.82,pitch+e.movementY*.002))
})
let pending=false,lastReady=-1000,lastSent=0,previous=idle(NaN)
const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
async function transmit(){
  if(!key||pending)return
  const play=active()
  const now=performance.now(),f=play?axis('KeyW','KeyS'):0,r=play?axis('KeyD','KeyA'):0
  const run=play&&!me?.ghost&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
  const hold=play&&keys.has('KeyQ'),use=play&&keys.has('KeyE')
  const warpKey=play&&me?.hero===5?(keys.has('Digit1')?1:keys.has('Digit2')?2:0):0
  // A change of any held input or a discrete event bypasses the idle keepalive.
  if(now-lastSent<(state.phase==='play'?240:1200)&&previous.yaw===yaw&&previous.f===f&&previous.r===r&&
    previous.run===run&&previous.hold===hold&&previous.use===use&&previous.warpKey===warpKey&&
    !edges.tap&&!edges.swing&&!edges.skill&&!edges.check&&!edges.drink&&!edges.med&&!edges.c)return
  const values=play?{...edges,yaw,f,r,run,hold,use,warpKey}:idle(yaw)
  previous=values;lastSent=now;pending=true;edges=idle()
  try{await post(state.phase==='play'?'input':'ping',values)}
  catch(err){
    if((err as Error).message==='房间连接已过期'){resetView();note('连接已过期，请重新加入')}
    else{previous=idle(NaN);note('正在重连房主…')}
  }finally{pending=false}
}
let last=0
function frame(ms:number){
  const dt=Math.min((ms-last)*.001,.1)
  last=ms
  if(active()&&!me?.searchTime&&!me?.channel&&me?.pack===-1&&!me.wrap)yaw+=dt*2.7*axis('ArrowRight','ArrowLeft')
  limitView()
  if(dirty){dirty=false;render()}
  view.draw(state,me,choice,yaw,pitch,ms*.001,dt,spectating,dialog==='match'?aim:undefined)
  requestAnimationFrame(frame)
}
try{
  view=stage(canvas);splash()
  if(key)void connect('resume')
  setInterval(()=>void transmit(),16)
  requestAnimationFrame(frame)
}catch(err){note('无法启动 3D 场景 · '+(err as Error).message);throw err}

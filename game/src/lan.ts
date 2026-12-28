import './lan.css'
import {stage} from './lan-art'
import {boxes,tree,lever,sled,presses,cutters,cableZ,ventZ} from './lan-map'
import {initial,idle,living,powered,access,done,labels,roster,type Player,type State} from './lan-rules'

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const screenRoot=$('screen'),canvas=$<HTMLCanvasElement>('stage')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const code=location.hash.slice(1)||location.pathname.split('/')[1]
const cache='santa-'+code
let key=sessionStorage.getItem(cache)||'',uid=0,urls:string[]=[],events:EventSource|undefined
let state=initial(),me:Player|undefined,view:ReturnType<typeof stage>
let choice=-1,loading=false,menu=false,stale=false,dialog='',notice=0
let yaw=0,pitch=.19,edges=idle(),drag=false
const keys=new Set<string>()
function note(line:string){
  $('notice').textContent=line;clearTimeout(notice)
  notice=window.setTimeout(()=>$('notice').textContent='',3700)
}
async function post(op:string,data:object={}){
  const result=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({key,op,...data}),signal:AbortSignal.timeout(5000)})
  const value=await result.json()
  if(!result.ok)throw Error(value.error)
  return value
}
function send(op:string,data:object={}){
  return post(op,data).catch(err=>note(err.message))
}
const button=(op:string,text:string,css='')=>'<button data-op="'+op+'" class="'+css+'">'+text+'</button>'
const header='<div class="seal">✦　HAPPY SANTA　 /　局域网对抗</div>'
function splash(){
  screenRoot.innerHTML='<div class="cover"><main>'+header+'<h1>圣诞夜班</h1><p>一名追猎者　 /　至多三名幸存者</p>'+
    '<form><label for="name">值班人姓名</label><input id="name" maxlength="12" autocomplete="nickname" required placeholder="输入名字">'+
    '<button class="primary">'+(location.hash?'创建房间':'加入房间')+'　→</button></form>'+
    '<small>IPv6 LAN　 ·　 2 – 4 人　 ·　 工厂</small></main></div>'
  $<HTMLInputElement>('name').value=localStorage.getItem('nightName')||''
  screenRoot.querySelector('form')!.onsubmit=e=>{
    e.preventDefault()
    const name=$<HTMLInputElement>('name').value
    localStorage.setItem('nightName',name)
    void connect('join',name)
  }
}
async function connect(op:string,name=''){
  try{
    const data=await post(op,{code,name})
    uid=data.id;key=data.key;urls=data.urls
    sessionStorage.setItem(cache,key)
    events?.close();events=new EventSource('/events?key='+key)
    events.onmessage=e=>receive(JSON.parse(e.data))
    events.onerror=()=>{stale=true;clearKeys();note('正在恢复与房主的连接…')}
  }catch(err){
    if(op==='resume'){key='';sessionStorage.removeItem(cache);splash()}
    note((err as Error).message)
  }
}
function resetView(){
  events?.close();events=undefined
  sessionStorage.removeItem(cache);key='';uid=0;me=undefined;state=initial()
  dialog='';loading=menu=stale=false;choice=-1;clearKeys();document.exitPointerLock?.()
  splash()
}
function receive(s:State){
  const old=state.phase,prev=me
  state=s;stale=false
  me=s.players.find(p=>p.id===uid)
  if(!me)return resetView()
  if(me.ghost!==prev?.ghost)choice=me.ghost?3:0
  if(old!==s.phase){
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
  if(prev&&s.phase==='play')sound(prev,me)
  render()
}
const status=(p:Player)=>p.life==='bag'?'麻袋 '+Math.ceil(p.ttl)+'s':p.life==='dead'?'淘汰':p.life==='down'?'倒地':p.life==='aboard'?'已上车':p.hp===1?'受伤':'健康'
function seats(){
  const select=state.phase==='select'
  return Array.from({length:4},(_,i)=>{
    const p=state.players[i]
    if(!p)return '<li class="empty">0'+(i+1)+'　等待加入</li>'
    const role=p.ghost?'追猎者':'幸存者'
    const swap=select&&me!.id===state.owner&&!me!.locked&&!p.locked&&p!==me
    return '<li><span><b class="'+(p.ghost?'scarlet':'')+'">'+role+'</b>　'+esc(p.name)+(p.id===state.owner?' ♛':'')+(p===me?' · 你':'')+
      '</span><span>'+(select?(p.hero>=0?roster[p.hero]:'待选')+(p.locked?' ✓':''):'已到场')+
      (swap?button('swap-'+p.id,'换位','mini'):'')+'</span></li>'
  }).join('')
}
function invites(){
  if(!urls.length)return '<p>未发现可分享的 IPv6 地址，请检查网卡。</p>'
  return '<label for="invite">邀请链接　 ·　 选择同一网卡的地址</label><div class="share"><select id="invite">'+
    urls.map(url=>'<option>'+esc(url)+'</option>').join('')+'</select>'+button('copy','复制')+'</div>'+
    '<small>如果地址以 fe80 开头，请把链接粘贴到「联机加入」窗口。</small>'
}
function room(p:Player){
  const owner=p.id===state.owner
  const select=state.phase==='select'
  const intro='<div class="cover '+(select?'select':'')+'"><main>'+header+'<h2>'+(select?'确认身份':'夜班候场室')+'</h2><ol>'+seats()+'</ol>'
  const exit=button('leave','离开房间','link')
  if(!select)return intro+(owner?invites():'')+'<div class="bottom">'+
    (owner?button('start','开始选角　→','primary'):'等待房主开始选角')+exit+'</div></main></div>'
  const roles=roster.map((name,i)=>(i>=3)===p.ghost?button('hero-'+i,name,i===choice?'active':''):'').join('')
  return intro+'<small>♛ 房主　 ·　 双方未确认时可换位</small><div class="bottom">'+
    (owner?button('reset','撤回候场室','link'):'')+exit+'</div>'+(owner&&state.players.length<4?invites():'')+'</main><aside><div class="seal">'+(p.ghost?'追猎者':'幸存者')+'　/　'+
    (p.ghost?'选择保密':'共同逃生')+'</div><h2>'+roster[choice]+'</h2><div class="roles">'+roles+'</div>'+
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
  if(state.launched)text('雪橇',sled.x,sled.z)
  for(const a of presses)text('压印',a.x,a.z)
  for(const a of cutters)text('剪票',a.x,a.z)
  if(!p.ghost)for(const a of state.loot)if(!a.taken){
    text(['挂饰球','星灯','姓名联','住址联','电箱','✚','饮','电'][a.kind],a.x,a.z,a.kind<5?'#ffbb85':'#99dec7',1.48)
  }
  for(const a of state.players)if(a.ghost===p.ghost&&a.life!=='dead'){
    c.beginPath();c.arc(a.x,a.z,.78,0,7)
    c.fillStyle=a===p?'#fff':a.hp?'#81eed5':'#ff6560';c.fill()
    if(a===p){
      c.save();c.translate(a.x,a.z);c.rotate(yaw)
      c.beginPath();c.moveTo(0,0);c.lineTo(-2,-4);c.lineTo(2,-4);c.fillStyle='#fffffa55';c.fill();c.restore()
    }else text(a.name,a.x,a.z-1.4,'#fff')
  }
  c.restore()
}
const bar=(value:number)=>'<i><em style="width:'+Math.round(100*value)+'%"></em></i>'
function play(p:Player){
  const s=state
  if(s.phase==='loading'||s.phase==='count'){
    return '<div class="veil"><div class="seal">厂区全开　 /　 '+(p.ghost?'追猎者':'幸存者')+'</div><h1>'+
      (s.phase==='count'?Math.ceil(-s.time):'装载中')+'</h1><p>'+(p.ghost?'左键挥击　 ·　 E 装袋或处决':'Tab 找任务　 ·　 长按 E 协作　 ·　 2 急救')+'</p><small>WASD 移动　 ·　 Shift 跑　 ·　 C 蹲下　 ·　 点击画面锁定视角</small>'+
      (s.phase==='loading'&&s.owner===p.id?button('reset','返回候场室','link'):'')+'</div>'
  }
  if(s.phase==='end')return '<div class="veil">'+header+'<h1>'+(s.win?'雪夜出逃':'全员失踪')+'</h1><p>'+esc(s.reason)+'</p><ol>'+
    s.players.map(a=>'<li>'+esc(a.name)+'　'+roster[a.hero]+'<b>'+(a.ghost?'淘汰 '+a.kills:status(a))+'</b></li>').join('')+'</ol>'+
    (s.owner===p.id?button('reset','返回候场室','primary'):'等待房主重新开房')+button('leave','离开','link')+'</div>'
  const team=living(s),need=team.length
  const checklist=access(s)?'全员登车　'+team.filter(a=>a.life==='aboard').length+' / '+need:
    powered(s)?s.launched?'雪橇已到站':'前往三区拉闸':'点亮树或接电'
  const carried=labels.filter((_,i)=>p.has&(1<<i)).join('　')
  const materials=(names:string[],start:number)=>names.map((name,i)=>{
    const bit=1<<(start+i)
    if(s.installed&bit)return '✓'+name
    const carrier=team.find(a=>a.has&bit)
    return carrier?name+' · '+esc(carrier.name):name
  }).join('　')
  const work=(n:number,limit:number)=>Math.floor(n*100/limit)+'%'
  const task='<strong>'+checklist+'</strong><br>树饰 '+work(s.tree,40)+'　接电 '+work(s.wire,60)+
    '<br>礼签 '+done(s.print)+' / '+need+'　剪票 '+done(s.cut)+' / '+need+
    (p.ghost?'':'<small>'+(!powered(s)?materials(['球','星'],0)+'　'+materials(['电箱'],4)+'<br>':'')+materials(['姓名联','住址联'],2)+'</small>')
  const line=p.life==='bag'?'麻袋中 · '+Math.ceil(p.ttl)+' 秒':p.life==='dead'?'已淘汰 · 观战中':p.life==='down'?'倒地':p.hint
  const help=(document.pointerLockElement!==canvas?'点击锁定视角　':'')+(p.ghost?'左键 / 空格 挥击　 E 装袋 / 处决':'E 互动　 1 饮料 ×'+p.drinks+'　 2 急救 ×'+p.med+'　 F 手电 '+Math.ceil(p.battery)+'s')
  const prompt=p.action?p.action+'　'+Math.floor(p.progress*100)+'%':line
  return '<div class="hud '+(p.hurt?'hurt':'')+'"><div class="orders">'+task+'</div><div class="team">'+
    s.players.filter(a=>!a.ghost).map(a=>'<div>'+esc(a.name)+'　<b class="'+(a.hp<2?'scarlet':'')+'">'+status(a)+'</b></div>').join('')+
    '</div><div class="feed">'+s.events.map(esc).join('<br>')+'</div><div class="controls"><b>'+roster[p.hero]+'</b>　'+help+
    '　 C 蹲下　 Tab 地图　 Esc 菜单</div><div class="prompt">'+(carried?'<small>携带　'+carried+'</small>':'')+
    (p.boost?'<small>加速　'+Math.ceil(p.boost)+'s</small>':'')+esc(prompt)+(p.action?bar(p.progress):'')+'</div>'+
    '<div class="aim">·</div></div>'
}
function overlay(){
  if(menu)return '<div class="veil"><h2>对局仍在进行</h2><p>WASD 移动　 Shift 奔跑　 C 切换蹲姿　 鼠标转向</p>'+
    '<p>左右方向键也能转向　 ·　 Tab 查看厂区图</p>'+button('go','继续','primary')+
    (state.owner===uid?button('reset','结束本局并返回候场室','link'):'')+button('leave','退出房间','link')+'</div>'
  if(keys.has('Tab'))return '<div class="map"><div class="seal">01　包装大厅　　　　　　　　　02　货架库　　　　　　　　　03　装车站</div>'+
    '<canvas id="plan" width="1440" height="680"></canvas><p>挂饰球 ＋ 星灯 → 装饰树　 或　 大电箱 → 接电　 →　拉闸</p><p>姓名联 ＋ 住址联 → 打印 → 剪票　 ·　 人齐登车</p></div>'
  return ''
}
function render(){
  if(!me)return
  const playing=state.phase==='play'
  const page=['lobby','select'].includes(state.phase)?room(me):play(me)
  const html=page+(playing?overlay():'')
  if(dialog!==html){
    const index=$<HTMLSelectElement>('invite')?.selectedIndex
    screenRoot.innerHTML=dialog=html
    if(index!==undefined&&$('invite'))$<HTMLSelectElement>('invite').selectedIndex=index
  }
  if($('plan'))tactical($<HTMLCanvasElement>('plan').getContext('2d')!,me)
}

let audio:AudioContext|undefined
function unlock(){
  audio??=new AudioContext()
  if(audio.state==='suspended')void audio.resume()
}
function sound(old:Player,p:Player){
  if(!audio||audio.state!=='running')return
  const hurt=p.hp<old.hp||p.hit&&p.recover>old.recover
  const attack=p.recover>old.recover
  const pickup=p.has!==old.has||p.med>old.med||p.drinks>old.drinks
  if(!hurt&&!attack&&!pickup)return
  const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime
  osc.type=hurt?'triangle':'sine'
  osc.frequency.setValueAtTime(pickup&&!hurt?1050:215,t)
  osc.frequency.exponentialRampToValueAtTime(pickup&&!hurt?670:40,t+.16)
  amp.gain.setValueAtTime(.12,t);amp.gain.exponentialRampToValueAtTime(.001,t+.24)
  osc.connect(amp).connect(audio.destination);osc.start();osc.stop(t+.26)
}
function lock(){
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{ /* drag to turn */ }
}
screenRoot.addEventListener('click',async e=>{
  const op=(e.target as HTMLElement).closest('button')?.dataset.op
  if(!op)return
  unlock()
  if(op==='copy'){
    const value=$<HTMLSelectElement>('invite').value
    try{await navigator.clipboard.writeText(value)}catch{
      const field=document.createElement('input')
      document.body.append(field);field.value=value;field.select()
      if(!document.execCommand('copy'))window.prompt('复制以下邀请链接',value)
      field.remove()
    }
    note('请把邀请链接发给同一局域网的伙伴')
  }else if(op.startsWith('swap-'))void send('swap',{id:Number(op.slice(5))})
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
const active=()=>state.phase==='play'&&!menu&&!stale
addEventListener('keydown',e=>{
  if(state.phase!=='play')return
  if(e.code==='Escape'&&!e.repeat){
    menu=!menu;clearKeys();if(menu)document.exitPointerLock?.();render()
    return
  }
  if(!active()||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='Tab')e.preventDefault()
  if(e.repeat)return
  keys.add(e.code)
  if(e.code==='KeyE')edges.tap=true
  if(e.code==='KeyC')edges.c=true
  if(e.code==='KeyF')edges.lamp=true
  if(e.code==='Digit1')edges.drink=true
  if(e.code==='Digit2')edges.med=true
  if(e.code==='Space')edges.swing=true
  if(e.code==='Tab')render()
})
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')render()})
addEventListener('blur',clearKeys)
addEventListener('mousedown',e=>{
  if(!active()||keys.has('Tab')||(e.target as HTMLElement).closest('button'))return
  unlock()
  drag=true
  if(document.pointerLockElement!==canvas)lock()
  if(e.button===0)edges.swing=true
})
addEventListener('mouseup',()=>drag=false)
addEventListener('contextmenu',e=>{if(active())e.preventDefault()})
addEventListener('mousemove',e=>{
  if(!active()||!drag&&document.pointerLockElement!==canvas)return
  yaw+=e.movementX*.003
  pitch=Math.max(-.44,Math.min(.82,pitch+e.movementY*.002))
})
let pending=false,lastReady=-1000,lastSent=0,previous=''
const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
async function transmit(){
  if(!key||pending)return
  const play=active()
  const values=play?{...edges,yaw,f:axis('KeyW','KeyS'),r:axis('KeyD','KeyA'),run:keys.has('ShiftLeft')||keys.has('ShiftRight'),use:keys.has('KeyE')}:idle(yaw)
  const current=JSON.stringify(values)
  if(performance.now()-lastSent<(state.phase==='play'?240:1200)&&previous===current)return
  previous=current;lastSent=performance.now();pending=true;edges=idle()
  try{await post(state.phase==='play'?'input':'ping',values)}
  catch(err){
    if((err as Error).message==='房间连接已过期'){resetView();note('连接已过期，请重新加入')}
    else{previous='';note('正在重连房主…')}
  }finally{pending=false}
}
let last=0
function frame(ms:number){
  const dt=Math.min((ms-last)*.001,.1)
  last=ms
  if(active())yaw+=dt*2.7*axis('ArrowRight','ArrowLeft')
  view.draw(state,me,choice,yaw,pitch,ms*.001,dt)
  requestAnimationFrame(frame)
}
try{
  view=stage(canvas);splash()
  if(key)void connect('resume')
  setInterval(()=>void transmit(),30)
  requestAnimationFrame(frame)
}catch(err){note('无法启动 3D 场景 · '+(err as Error).message);throw err}

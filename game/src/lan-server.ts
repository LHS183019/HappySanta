import {gzipSync} from 'node:zlib'
import {releaseRoutes} from './lan-bots'
import {baseline,delta} from './lan-delta'
import {createServer,request,type ServerResponse,type IncomingMessage} from 'node:http'
import {BlockList,isIPv6} from 'node:net'
import {randomBytes} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {readFileSync,readdirSync} from 'node:fs'
import {join,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {calibration,initial,member,idle,remove,step,tick,selectionReady,roster,hunterRole,botSurvivor,type Input,type Player,type State} from './lan-rules'

const secret=()=>randomBytes(18).toString('hex')
const creator=secret(),invite=secret()
const interfaces=Object.entries(networkInterfaces()).flatMap(([name,list])=>
  (list||[]).flatMap(a=>a.family==='IPv6'&&!a.internal?[{...a,name}]:[]))
const allowed=new BlockList()
allowed.addAddress('::1','ipv6')
for(const a of interfaces){
  // Temporary addresses can be reported as /128 on a shared LAN.
  allowed.addSubnet(a.address.split('%')[0],64,'ipv6')
}
const port=Number(process.env.SANTA_PORT||12255)
const urls=[...new Set(interfaces.map(a=>a.address.split('%')[0]))]
  .sort((a,b)=>Number(a.startsWith('fe80'))-Number(b.startsWith('fe80')))
  .map(a=>'http://['+a+']:'+port+'/'+invite+'/')
const adapters=urls.map(url=>interfaces.find(a=>url.includes('['+a.address.split('%')[0]+']'))?.name??'')
const s=initial()
const inputs=new Map<number,Input>()
type Client={p:Player,lastMail?:number,last:number,out?:ServerResponse,synced?:boolean}
const clients=new Map<string,Client>()
let next=1
function reset(){
  releaseRoutes(s);base=undefined
  const players=s.players.filter(p=>!p.bot).map(p=>Object.assign(p,member(p.id,p.name,p.id===s.owner)))
  Object.assign(s,initial(),{players,owner:s.owner})
  inputs.clear()
}
function leave(key:string){
  const client=clients.get(key)
  if(!client)return
  client.out?.end();clients.delete(key);inputs.delete(client.p.id)
  remove(s,client.p)
  if(!clients.size){reset();base=undefined}
}
function snapshot(p:Player){
  if(s.phase!=='select')return s
  return {...s,players:s.players.map(a=>a.ghost&&!p.ghost?{...a,hero:-1}:a)}
}
// All writable streams share a single ordered baseline. A new or backpressured
// connection receives a complete frame before it may consume deltas again.
let base:State|undefined
const event=(value:unknown)=>'data: '+JSON.stringify(value)+'\n\n'
function publish(){
  if(!clients.size){base=undefined;return}
  const selecting=s.phase==='select'
  const change=selecting?s:delta(base,s,true)
  if(selecting)base=undefined
  else if(change===s)base=baseline(s)
  let full='',patch='',masked=''
  for(const client of clients.values()){
    const {out,p}=client
    if(!out||out.writableEnded||out.destroyed||out.writableLength>8192){client.synced=false;continue}
    if(selecting){
      out.write(p.ghost?(full||=event(s)):(masked||=event(snapshot(p))))
      client.synced=false
    }else{
      out.write(!client.synced||change===s?(full||=event(s)):(patch||=event(change)))
      client.synced=true
    }
  }
}
const axis=(n:unknown)=>n===-1||n===1?n:0
function accept(p:Player,v:Record<string,unknown>){
  const old=inputs.get(p.id)??idle()
  const yaw=typeof v.yaw==='number'&&Number.isFinite(v.yaw)?v.yaw%(2*Math.PI):p.yaw
  const pitch=typeof v.pitch==='number'&&Number.isFinite(v.pitch)?Math.min(.82,Math.max(-.44,v.pitch)):old.pitch
  const aspect=typeof v.aspect==='number'&&Number.isFinite(v.aspect)?Math.min(4,Math.max(.25,v.aspect)):old.aspect
  old.pitch=pitch;old.aspect=aspect;old.yaw=yaw
  old.f=axis(v.f);old.r=axis(v.r);old.run=!!v.run;old.use=!!v.use;old.hold=!!v.hold
  old.warpKey=v.warpKey===1||v.warpKey===2?v.warpKey:0
  old.skill||=!!v.skill;old.c||=!!v.c;old.med||=!!v.med;old.check||=!!v.check
  old.drink||=!!v.drink;old.tap||=!!v.tap;old.swing||=!!v.swing
  inputs.set(p.id,old)
}
function command(v:Record<string,unknown>,local:boolean){
  const key=String(v.key),client=clients.get(key)
  if(v.op==='join'){
    const host=local&&v.code===creator
    if(!host&&v.code!==invite)throw Error('请使用房主分享的邀请链接')
    if(!host&&!s.players.length)throw Error('请等待房主创建房间')
    if(!['lobby','select'].includes(s.phase))throw Error('对局已经开始')
    if(s.players.length>=5)throw Error('房间已满')
    const name=String(v.name||'').trim().replace(/[\x00-\x1f<>]/g,'').slice(0,12)
    if(!name||s.players.some(p=>p.name===name))throw Error('请输入不重复的名字')
    const token=secret(),p=member(next++,name,!s.players.length)
    if(!s.players.length)s.owner=p.id
    s.players.push(p);clients.set(token,{p,last:Date.now()})
    return {key:token,id:p.id,urls,adapters}
  }
  if(!client)throw Error('房间连接已过期')
  const p=client.p,owner=s.owner===p.id
  client.last=Date.now()
  switch(v.op){
    case 'resume':return {key,id:p.id,urls,adapters}
    case 'leave':leave(key);break
    case 'react':{
      if(s.phase!=='lobby'&&s.phase!=='select')break
      const to=s.players.find(a=>a.id===v.id)
      if(!to||typeof v.i!=='number'||!Number.isInteger(v.i)||v.i<0||v.i>8)break
      if(client.last-(client.lastMail??0)<900)throw Error('请稍等一下再发送')
      client.lastMail=client.last;p.symbol=v.i;p.recipient=to.id;p.mail++
      break
    }
    case 'bot':
      if(owner&&s.phase==='lobby'&&s.players.length<5){
        const id=next++
        s.players.push({...member(id,'练习机 '+id,false),bot:true,ready:true})
      }
      break
    case 'removeBot':
      if(owner&&s.phase==='lobby')s.players=s.players.filter(a=>!a.bot||a.id!==v.id)
      break
    case 'start':
      if(owner&&s.phase==='lobby'){
        s.phase='select'
        for(const a of s.players)a.hero=a.ghost?3:a.bot?botSurvivor(a.id):0
      }
      break
    case 'reset':if(owner)reset();break
    case 'swap':{
      const other=s.players.find(a=>a.id===v.id)
      if(!owner||!other||s.phase!=='select'||p.locked||other.locked)throw Error('只能和未确认的玩家换位')
      const role=p.ghost
      p.ghost=other.ghost;other.ghost=role
      const i=s.players.indexOf(p),j=s.players.indexOf(other)
      s.players[i]=other;s.players[j]=p
      for(const a of [p,other])a.hero=a.ghost?3:a.bot?botSurvivor(a.id):0
      break
    }
    case 'unconfirm':
      if(s.phase==='select'&&p.locked&&!selectionReady(s))p.locked=false
      break
    case 'choose':
      if(s.phase==='select'&&!p.locked&&typeof v.id==='number'&&Number.isInteger(v.id)
        &&v.id>=0&&v.id<roster.length&&p.ghost===hunterRole(v.id)){
        p.hero=v.id;p.locked=!!v.lock
      }
      break
    case 'ready':if(s.phase==='loading')p.ready=true;break
    case 'calibrate':{
      const u=inputs.get(p.id)
      if(u&&s.phase==='play')calibration(p,u,v.id,v.second,v.at)
      break
    }
    case 'input':if(s.phase==='play')accept(p,v);break
  }
  return {}
}
const directory=join(process.cwd(),'dist','lan')
const assets=new Map<string,Buffer>()
function walk(path:string){
  for(const f of readdirSync(join(directory,path),{withFileTypes:true})){
    const file=path+'/'+f.name
    if(f.isDirectory())walk(file)
    else if(f.isFile())assets.set(file,readFileSync(join(directory,file)))
  }
}
const compressed=new Map<string,Buffer>()
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wav':'audio/wav'}
// A cross-subnet guest must know the current invitation and get an explicit
// per-address decision in the host terminal. Never infer access from headers.
const campus=process.argv.includes('--campus')
const waiting=new Map<number,{address:string,expires:number}>()
let sequence=0
function visitor(address:string){
  if(!campus)return '访客 IPv6 与房主不在同一 /64。请房主使用「联机开房-校园网.cmd」重开后分享新邀请。'
  const now=Date.now()
  for(const [id,v] of waiting){
    if(v.expires<=now)waiting.delete(id)
    else if(v.address===address)return '请房主在开房窗口允许申请 '+id+'，然后刷新此页。'
  }
  if(waiting.size>=8)return '待处理的申请较多，请稍后再试。'
  const id=++sequence
  waiting.set(id,{address,expires:now+120000})
  console.log('跨网段申请 '+id+'  来自 '+address+'。与伙伴核对编号后，输入 '+id+' 并回车放行该地址。忽略则两分钟后失效。')
  return '请把申请编号 '+id+' 告诉房主。房主在开房窗口同意后，请刷新此页。'
}
function serve(req:IncomingMessage,res:ServerResponse){
  const addr=req.socket.remoteAddress?.split('%')[0]||''
  const local=addr==='::1'
  const host=req.headers.host||''
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Frame-Options','DENY')
  const [path,query]=(req.url||'/').split('?')
  const refusal=!/^\[[a-f0-9:]+\]:\d+$/i.test(host)?'邀请地址格式错误，请复制完整链接。':
    req.headers.origin&&req.headers.origin!=='http://'+host?'浏览器来源与邀请地址不一致，请直接打开原始邀请。':
    allowed.check(addr,'ipv6')?'':req.method==='GET'&&path==='/'+invite+'/'?visitor(addr):'请使用房主本次分享的完整邀请链接。'
  if(refusal){
    res.writeHead(403,{'Content-Type':'text/plain; charset=utf-8'}).end('邀请被拒绝。'+refusal);return
  }
  if(req.method==='GET'&&path==='/events'){
    const client=clients.get(new URLSearchParams(query).get('key')||'')
    if(!client){res.writeHead(403).end();return}
    client.out?.end()
    client.synced=false;client.out=res
    res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'})
    res.write('retry: 900\n\n')
    res.on('close',()=>{if(client.out===res){client.out=undefined;client.synced=false}})
    publish();return
  }
  if(req.method==='POST'&&path==='/control'&&req.headers['content-type']==='application/json'){
    let data=''
    req.setEncoding('utf8')
    req.on('data',d=>{data+=d;if(data.length>2048)req.destroy()})
    req.on('end',()=>{
      res.setHeader('Content-Type','application/json')
      try{
        const v=JSON.parse(data),answer=command(v,local)
        if(v.op!=='input'&&v.op!=='ping'&&v.op!=='calibrate')publish()
        else if(v.ack===false){res.writeHead(204).end();return}
        res.end(JSON.stringify(answer))
      }catch(e){res.writeHead(400).end(JSON.stringify({error:e instanceof Error?e.message:'请求失败'}))}
    })
    return
  }
  const prefix='/'+invite+'/'
  if(!path.startsWith(prefix)){res.writeHead(404).end();return}
  const file=path===prefix?'/lan.html':path.slice(prefix.length-1),body=assets.get(file)
  if(req.method!=='GET'||!body){res.writeHead(404).end();return}
  if(/^\/assets\/.+-[\w-]{8,}\./.test(file))res.setHeader('Cache-Control','private, max-age=31536000, immutable')
  res.setHeader('Vary','Accept-Encoding')
  const zipped=compressed.get(file)
  const gzip=zipped&&/\bgzip\b/.test(req.headers['accept-encoding']||'')
  if(gzip)res.setHeader('Content-Encoding','gzip')
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'})
  res.end(gzip?zipped:body)
}
function launch(link:string){
  console.log('\n'+link+'\n')
  if(process.argv.includes('--open')&&process.platform==='win32')
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',link],{windowsHide:true})
}
function hostGame(){
  if(campus){
    console.log('校园网模式 · 跨网段访客需逐个批准。只批准已核对的编号，关闭窗口后授权清空。')
    createInterface({input:process.stdin,output:process.stdout}).on('line',line=>{
      const id=Number(line.trim()),v=waiting.get(id)
      waiting.delete(id)
      if(!v||Date.now()>=v.expires){console.log('申请不存在或已过期。');return}
      allowed.addAddress(v.address,'ipv6')
      console.log('已放行申请 '+id+'，请伙伴刷新邀请页。')
    })
  }
  walk('')
  for(const [name,bytes] of assets)if(/\.(html|css|js)$/.test(name))compressed.set(name,gzipSync(bytes,{level:3}))
  const server=createServer({noDelay:true,keepAlive:true,keepAliveTimeout:15000},serve)
  server.maxConnections=80
  server.listen({host:'::',port,ipv6Only:true},()=>{
    console.log('房主专用地址，请勿转发。浏览器中创建房间后复制邀请。关闭此窗口结束服务。')
    launch('http://[::1]:'+port+'/'+invite+'/#'+creator)
  })
  let lastKeepAlive=0
  let nextTick=performance.now()
  function simulate(){
    let expired=false
    const wall=Date.now()
    for(const [k,c] of clients){
      const age=wall-c.last
      if(age>700)inputs.delete(c.p.id)
      if(age>(s.phase==='loading'?90000:20000)){leave(k);expired=true}
    }
    // Accumulate elapsed time so coarse Windows timers don't slow the game clock.
    const now=performance.now()
    if(now<nextTick){if(expired)publish();setTimeout(simulate,Math.ceil(nextTick-now));return}
    nextTick=Math.max(nextTick,now-100)
    const phase=s.phase
    do{tick(s,inputs);nextTick+=step*1000}while(now>=nextTick)
    if(s.phase==='play'||s.phase==='count'||phase!==s.phase||expired)publish()
    else if(now-lastKeepAlive>10000){
      for(const c of clients.values())if(c.out&&!c.out.writableEnded)c.out.write(': ping\n\n')
      lastKeepAlive=now
    }
    setTimeout(simulate,Math.max(1,Math.ceil(nextTick-performance.now())))
  }
  simulate()
}
// Browsers cannot put an interface scope on a link-local IPv6 URL.
// Bind a loopback-only bridge to the single literal address of this invite.
async function bridge(){
  const rl=createInterface({input:process.stdin,output:process.stdout})
  const raw=(await rl.question('粘贴房主的邀请链接后回车 > ')).trim()
  rl.close()
  const m=raw.match(/^http:\/\/\[([a-f0-9:]+)\]:(\d{1,5})\/([a-f0-9]{36})\/?$/i)
  if(!m||!isIPv6(m[1]))throw Error('邀请格式不正确')
  if(!allowed.check(m[1],'ipv6'))throw Error('跨网段请直接用浏览器打开校园网模式的邀请，请房主核对申请编号')
  const port=Number(m[2])
  const hosts=m[1].startsWith('fe80:')?interfaces.filter(a=>a.scopeid).map(a=>m[1]+'%'+a.scopeid):[m[1]]
  for(const hostname of hosts){
    const ok=await new Promise<boolean>(resolve=>{
      const probe=request({hostname,port,path:'/'+m[3]+'/',headers:{host:'['+m[1]+']:'+port}},res=>{
        res.resume();resolve(res.statusCode===200)
      })
      probe.setTimeout(1800,()=>probe.destroy());probe.on('error',()=>resolve(false));probe.end()
    })
    if(!ok)continue
    const server=createServer((req,res)=>{
      const host=req.headers.host
      if(!host?.startsWith('[::1]:')||req.headers.origin&&req.headers.origin!=='http://'+host){
        res.writeHead(403).end();return
      }
      const remote=request({hostname,port,path:req.url,method:req.method,headers:{host:'['+m[1]+']:'+port,'accept-encoding':req.headers['accept-encoding']||'','content-type':req.headers['content-type']||''}},r=>{
        res.writeHead(r.statusCode||502,r.headers);r.pipe(res)
      })
      res.on('close',()=>remote.destroy())
      remote.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()})
      req.pipe(remote)
    })
    server.listen(0,'::1',()=>{
      const addr=server.address()
      if(addr&&typeof addr==='object')launch('http://[::1]:'+addr.port+'/'+m[3]+'/')
    })
    return
  }
  throw Error('没有找到房主，请确认同一局域网、IPv6 和防火墙设置')
}
if(process.argv.includes('--join'))void bridge()
else hostGame()
